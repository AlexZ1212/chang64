/* chang64 - tournois du week-end : l'historique (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Le tournoi lui-meme (inscription, appariements, classement en direct,
 * ecran de fin) vit dans le serveur des parties : worker-parties/arene.js,
 * routes /api/partie/tournoi et /api/partie/tournoi-ws. Ici, seulement ce qui
 * se LIT dans la base une fois le tournoi fini : les tournois passes, mes
 * resultats, le classement d'un tournoi. Rien n'est ecrit.
 *
 * Routes, toutes sous /api/tournoi/, toutes avec une session, toutes en GET :
 *   liste            -> { prochain, recents:[...], miens:[...], compteurs, seuils }
 *   classement?id=   -> { id, debut, cad, joueurs, liste:[...], moi }
 *
 * Un classement ne montre que des pseudos et des chiffres, comme les
 * tableaux. Une fiche devenue privee depuis n'y apparait plus (sauf a son
 * proprietaire) : son rang reste simplement vide pour les autres.
 *
 * Tournoi de classe (2026-12) : « liste » rend aussi mes tournois de classe
 * (g: 1 pour une classe, 2 pour un club) ; « classement » n'est lu que par les membres de la classe et son
 * enseignant, et montre alors toute la classe, fiches privees comprises
 * (c'est le tournoi des eleves proteges ; choix d'Alexandre du 01/12 : la
 * classe seulement, aucun lien public). Pour tout autre membre, le tournoi
 * n'existe pas. */
import { _commun } from "../compte/[[route]].js";
import { tournoiParId, tournoisAutour, VAINQUEUR_MIN, PODIUM_MIN, TOURNOI_MAX, STAT_TOURNOIS, STAT_PODIUMS, STAT_VICTOIRES, CLASSE_ID, CLASSE_TOP } from "./regles.js";
const { json, erreur, sessionLire } = _commun;

const RECENTS = 10;        /* derniers tournois montres */
const MIENS = 20;          /* mes derniers tournois */
const LIGNES = 50;         /* lignes du classement d'un tournoi */

async function rListe(s, env, now) {
  const tout = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const recents = await tout("SELECT id, debut, cad, joueurs FROM tournois WHERE groupe_id = 0 AND etat = 2 ORDER BY debut DESC LIMIT ?1", RECENTS);
  const miens = (await tout(
    "SELECT t.id, t.debut, t.cad, t.joueurs, t.groupe_id AS g, (SELECT sorte FROM groupes WHERE id = t.groupe_id) AS sorte, j.rang, j.points, j.v, j.n, j.d FROM tournois_joueurs j JOIN tournois t ON t.id = j.tournoi_id " +
    "WHERE j.compte_id = ?1 AND t.etat = 2 ORDER BY t.debut DESC LIMIT ?2", s.id, MIENS)).map(x => { const g = x.g ? (x.sorte === 2 ? 2 : 1) : 0; delete x.sorte; return Object.assign(x, { g }); });
  /* Les compteurs des badges : tournois joues, podiums, victoires. */
  const compteurs = { n: 0, podium: 0, v: 0 };
  try {
    for (const x of await tout("SELECT cle, valeur FROM stats WHERE compte_id = ?1 AND cle IN (?2, ?3, ?4)", s.id, STAT_TOURNOIS, STAT_PODIUMS, STAT_VICTOIRES)) {
      compteurs[x.cle === STAT_TOURNOIS ? "n" : x.cle === STAT_PODIUMS ? "podium" : "v"] = x.valeur;
    }
  } catch (e) {}
  return json({ h: now, prochain: tournoisAutour(now).prochain, recents, miens, compteurs, seuils: { vainqueur: VAINQUEUR_MIN, podium: PODIUM_MIN, max: TOURNOI_MAX } });
}

async function rClassement(s, request, env) {
  const id = new URL(request.url).searchParams.get("id") || "";
  const classe = CLASSE_ID.test(id);
  if (!classe && !tournoiParId(id)) return erreur("requete", 400);
  const t = await env.DB.prepare("SELECT id, debut, cad, joueurs, groupe_id AS g, (SELECT sorte FROM groupes WHERE id = groupe_id) AS sorte FROM tournois WHERE id = ?1 AND etat = 2 AND " + (classe ? "groupe_id <> 0" : "groupe_id = 0")).bind(id).first();
  if (!t) return erreur("tournoi", 404);
  /* Un tournoi de classe : pour la classe et son enseignant seulement. */
  if (classe && !(await env.DB.prepare(
    "SELECT 1 AS x FROM groupes g WHERE g.id = ?1 AND (g.prof = ?2 OR EXISTS (SELECT 1 FROM groupes_membres m WHERE m.groupe_id = g.id AND m.compte_id = ?2))"
  ).bind(t.g, s.id).first())) return erreur("tournoi", 404);
  const ligne = x => Object.assign({ rang: x.rang, p: x.p, points: x.points, v: x.v, n: x.n, d: x.d }, x.id === s.id ? { moi: 1 } : {});
  const liste = ((await env.DB.prepare(
    "SELECT j.compte_id AS id, j.rang, j.points, j.v, j.n, j.d, c.pseudo AS p FROM tournois_joueurs j JOIN comptes c ON c.id = j.compte_id " +
    "WHERE j.tournoi_id = ?1 AND (?4 = 1 OR c.prive = 0 OR c.id = ?2) ORDER BY j.rang, c.pseudo LIMIT ?3"
  ).bind(id, s.id, classe ? CLASSE_TOP : LIGNES, classe ? 1 : 0).all()).results || []).map(ligne);
  let moi = liste.find(x => x.moi) || null;
  if (!moi) {
    const m = await env.DB.prepare("SELECT j.compte_id AS id, j.rang, j.points, j.v, j.n, j.d, c.pseudo AS p FROM tournois_joueurs j JOIN comptes c ON c.id = j.compte_id WHERE j.tournoi_id = ?1 AND j.compte_id = ?2").bind(id, s.id).first();
    if (m) moi = ligne(m);
  }
  return json(Object.assign({ id: t.id, debut: t.debut, cad: t.cad, joueurs: t.joueurs, liste, moi }, classe ? { g: t.sorte === 2 ? 2 : 1 } : {}));
}

export async function onRequest({ request, env, params }) {
  try {
    if (!env.DB) return erreur("indisponible", 503);
    const route = [].concat(params && params.route || []).join("/"), now = Date.now();
    if (request.method !== "GET" || !["liste", "classement"].includes(route)) return erreur("inconnu", 404);
    const s = await sessionLire(request, env, now);
    if (!s) return erreur("session", 401);
    return route === "liste" ? await rListe(s, env, now) : await rClassement(s, request, env);
  } catch (e) {
    /* Jamais de detail d'erreur dans la reponse. Tables pas encore creees : « indisponible ». */
    return /no such table/i.test(String(e && e.message)) ? erreur("indisponible", 503) : erreur("serveur", 500);
  }
}

/* Pour les tests seulement. */
export const _essai = { RECENTS, MIENS, LIGNES };
