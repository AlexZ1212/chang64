/* chang64 - tournois du week-end : les regles (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Ce fichier ne sert aucune adresse (il n'exporte pas onRequest) : il tient
 * ce que les tournois ont de commun entre les trois serveurs :
 *   - le serveur des parties  (worker-parties/arene.js) : l'arene elle-meme ;
 *   - le serveur des tournois (functions/api/tournoi/[[route]].js) : l'historique ;
 *   - le serveur du compte    (functions/api/compte/[[route]].js) : suppression,
 *     menage, export.
 * Il n'importe rien et ne demande que la base (env.DB).
 *
 * Les decisions d'Alexandre (QCM du 28/11 et du 30/11) :
 *   - une arene de 30 minutes le samedi et le dimanche a 17 h, heure de Paris ;
 *   - Blitz 5+3 (la cadence numero 1 du serveur des parties), qui compte pour
 *     l'Elo Blitz comme toute partie entre membres ;
 *   - 2 points la victoire, 1 la nulle, 0 la defaite ; a egalite, celui qui a
 *     joue le moins de parties passe devant, puis le meilleur Elo ;
 *   - FERME aux fiches privees et aux eleves d'une Classe : un tournoi public
 *     met face a des inconnus. C'est le serveur qui refuse, pas l'ecran ;
 *   - 300 joueurs au plus par tournoi (ce qui tient dans l'offre gratuite de
 *     Cloudflare, voir le compte rendu) ;
 *   - badge « Vainqueur » a partir de 4 joueurs classes, « Podium » a partir
 *     de 6 ; les recompenses ne tombent qu'une fois le classement arrete ;
 *   - jamais de texte libre : un tournoi ne garde que des numeros et des
 *     chiffres.
 *
 * Tables : tournois, tournois_joueurs (compte-schema.sql), ecrites UNE fois, a
 * la fin ; les compteurs des badges vont dans stats (« tournoi.n »,
 * « tournoi.podium », « tournoi.v »). Tant que ces tables n'existent pas, le
 * tournoi se joue quand meme : seul l'historique n'est pas garde.
 *
 * LE TOURNOI DE CLASSE (2026-12, colonne groupe_id) a ses propres regles, en
 * bas de ce fichier : qui entre (les membres de la classe, et son
 * enseignant), qui sort en cours de route, et une annonce ecrite au
 * lancement a la place du calendrier. L'arene elle-meme est la meme. */
const MIN = 60e3, HEURE = 3600e3, JOUR = 864e5;
export const TOURNOI_CAD = 1;                   /* 5+3, numero de CADENCES dans worker-parties/index.js (jamais renumeroter) */
export const TOURNOI_DUREE = 30 * MIN;          /* apres, plus aucune partie ne commence */
export const TOURNOI_INSCRIPTION = 10 * MIN;    /* on peut entrer dix minutes avant le debut */
export const TOURNOI_PROLONGATION = 30 * MIN;   /* les parties en cours a la fin vont a leur terme ; passe ce delai, le classement est arrete sans elles */
export const TOURNOI_MAX = 300;                 /* joueurs par tournoi */
export const TOURNOI_ARENE_GARDE = JOUR;        /* l'arene (ecran de fin) reste un jour, puis l'historique vient de la base */
export const TOURNOI_GARDE = 365 * JOUR;        /* un tournoi est garde un an dans la base */
export const TOURNOI_HEURE = 17;                /* heure de Paris */
export const TOURNOI_JOURS = [6, 0];            /* samedi, dimanche (getUTCDay) */
export const VAINQUEUR_MIN = 4;                 /* joueurs classes pour que le badge « Vainqueur » tombe */
export const PODIUM_MIN = 6;                    /* ... et pour le badge « Podium » */
export const POINTS = { v: 2, n: 1, d: 0 };
export const STAT_TOURNOIS = "tournoi.n", STAT_PODIUMS = "tournoi.podium", STAT_VICTOIRES = "tournoi.v";

/* ---------- Le calendrier ---------- */
/* Pas de table : les tournois se deduisent de l'heure. L'heure de Paris suit
   la regle europeenne : heure d'ete du dernier dimanche de mars au dernier
   dimanche d'octobre, le changement se faisant a 1 h en temps universel. */
function dernierDimanche(annee, mois) {
  const d = new Date(Date.UTC(annee, mois + 1, 0, 1));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.getTime();
}
/* Avance de Paris sur le temps universel, en heures : 2 l'ete, 1 l'hiver. */
export function parisDecalage(ms) {
  const a = new Date(ms).getUTCFullYear();
  return ms >= dernierDimanche(a, 2) && ms < dernierDimanche(a, 9) ? 2 : 1;
}
const deux = n => String(n).padStart(2, "0");
/* Le tournoi d'un jour de Paris (annee, mois de 0 a 11, jour), ou null si ce
   n'est ni un samedi ni un dimanche. id : « 2026-12-05-17 ». */
function tournoiDuJour(a, m, j) {
  const midi = Date.UTC(a, m, j, 12), d = new Date(midi);
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m || d.getUTCDate() !== j) return null;
  if (!TOURNOI_JOURS.includes(d.getUTCDay())) return null;
  const debut = Date.UTC(a, m, j, TOURNOI_HEURE) - parisDecalage(midi) * HEURE;
  return {
    id: a + "-" + deux(m + 1) + "-" + deux(j) + "-" + TOURNOI_HEURE,
    debut, fin: debut + TOURNOI_DUREE, inscription: debut - TOURNOI_INSCRIPTION, cad: TOURNOI_CAD
  };
}
/* Le tournoi d'un identifiant, ou null s'il ne designe pas un vrai tournoi du
   calendrier (on ne fait pas naitre une arene pour une date inventee). */
export function tournoiParId(id) {
  const m = typeof id === "string" && id.match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})$/);
  if (!m || +m[4] !== TOURNOI_HEURE || +m[1] < 2026 || +m[1] > 2200) return null;
  return tournoiDuJour(+m[1], +m[2] - 1, +m[3]);
}
/* Les tournois autour d'un instant : { prochain, dernier }.
   prochain : le premier qui n'est pas encore fini (celui qui se joue en ce
   moment, s'il y en a un) ; dernier : le plus recent deja fini. */
export function tournoisAutour(now) {
  const ici = new Date(now + parisDecalage(now) * HEURE);
  const jour = k => {
    const d = new Date(Date.UTC(ici.getUTCFullYear(), ici.getUTCMonth(), ici.getUTCDate() + k, 12));
    return tournoiDuJour(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };
  let prochain = null, dernier = null;
  for (let k = 0; k <= 8 && !prochain; k++) { const t = jour(k); if (t && t.fin > now) prochain = t; }
  for (let k = 0; k >= -8 && !dernier; k--) { const t = jour(k); if (t && t.fin <= now) dernier = t; }
  return { prochain, dernier };
}

/* ---------- Qui entre, qui sort ---------- */
/* Pourquoi ce membre n'entre pas dans un tournoi public : "classe" (eleve
   d'une Classe), "prive" (fiche privee), ou "" s'il peut entrer. En cas de
   panne de la base, on n'entre pas ("indisponible") : dans le doute, un
   enfant n'est pas mis face a des inconnus. */
export async function tournoiFerme(env, id) {
  try {
    if (await protegeSur(env, id)) return "classe";
    const c = await env.DB.prepare("SELECT prive FROM comptes WHERE id = ?1").bind(id).first();
    if (!c) return "indisponible";
    return c.prive === 1 ? "prive" : "";
  } catch (e) { return "indisponible"; }
}
/* Comme protege() de groupe/regles.js, qui repond « non » quand la base est en
   panne (le reste du site ne doit pas en souffrir). Ici c'est l'inverse qu'il
   faut : une panne ne doit laisser entrer personne. Les tables des classes
   absentes, en revanche, veulent bien dire « personne n'est dans une classe ». */
async function protegeSur(env, id) {
  try {
    return !!(await env.DB.prepare(
      "SELECT 1 AS x FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id WHERE m.compte_id = ?1 AND g.sorte = 1 LIMIT 1"
    ).bind(id).first());
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) return false;
    throw e;
  }
}
/* En cours de tournoi : parmi ces comptes, ceux qui ne doivent plus etre
   apparies ni classes (compte supprime, fiche devenue privee, entree dans une
   Classe). Une requete pour toute la liste. Rend un Set de numeros, ou null si
   la base ne repond pas : l'appelant n'apparie alors personne. */
export async function tournoiSortis(env, ids) {
  ids = Array.from(new Set((ids || []).filter(Number.isInteger)));
  if (!ids.length) return new Set();
  const garder = async avecClasses => new Set(((await env.DB.prepare(
    "SELECT c.id FROM comptes c WHERE c.id IN (SELECT value FROM json_each(?1)) AND c.prive = 0" +
    (avecClasses ? " AND NOT EXISTS (SELECT 1 FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id WHERE m.compte_id = c.id AND g.sorte = 1)" : "")
  ).bind(JSON.stringify(ids)).all()).results || []).map(x => x.id));
  let gardes;
  try { gardes = await garder(true); } catch (e) {
    if (!/no such table/i.test(String(e && e.message))) return null;
    try { gardes = await garder(false); } catch (e2) { return null; }
  }
  return new Set(ids.filter(i => !gardes.has(i)));
}
/* Les blocages entre ces comptes : [[a, b], ...], a ayant bloque b. Deux
   joueurs dont l'un a bloque l'autre ne sont jamais apparies. Sans la table,
   personne n'est bloque (comme partout ailleurs). */
export async function tournoiBlocages(env, ids) {
  ids = Array.from(new Set((ids || []).filter(Number.isInteger)));
  if (ids.length < 2) return [];
  try {
    const j = JSON.stringify(ids);
    return ((await env.DB.prepare(
      "SELECT compte_id AS a, bloque_id AS b FROM blocages WHERE compte_id IN (SELECT value FROM json_each(?1)) AND bloque_id IN (SELECT value FROM json_each(?1))"
    ).bind(j).all()).results || []).map(x => [x.a, x.b]);
  } catch (e) { return []; }
}

/* ---------- Le classement ---------- */
/* Fonction pure. joueurs : [{ id, pts, parties, elo, ... }]. Rend une copie
   triee, chaque joueur recevant son rang : points, puis MOINS de parties
   jouees, puis meilleur Elo (celui de son entree dans le tournoi). Deux
   joueurs egaux sur les trois ont le meme rang ; le suivant saute des places
   (1, 2, 2, 4). Le numero de compte ne sert qu'a rendre l'ordre stable. */
export function classer(joueurs) {
  const ordre = (a, b) => b.pts - a.pts || a.parties - b.parties || b.elo - a.elo;
  const l = joueurs.slice().sort((a, b) => ordre(a, b) || a.id - b.id);
  let rang = 0;
  return l.map((x, i) => {
    if (!i || ordre(l[i - 1], x)) rang = i + 1;
    return Object.assign({}, x, { rang });
  });
}

/* ---------- L'ecriture, une seule fois, a la fin ---------- */
/* t : { id, debut, cad, groupe } ; classes : [{ id, rang, pts, v, n, d }].
   Un seul lot (une transaction dans D1) : les compteurs des badges, les
   resultats, puis la ligne du tournoi. Chaque instruction porte sa propre
   garde « le tournoi n'est pas encore ecrit » : un second passage ne change
   rien, ni les rangs ni les compteurs. La liste voyage dans UN parametre
   (json_each) : le nombre d'instructions ne depend pas du nombre de joueurs
   (D1 n'en permet que 50 par appel en offre gratuite).
   Rend true si le tournoi est dans la base apres l'appel. */
export async function tournoiEcrire(env, t, classes) {
  if (!classes.length) return true;
  const liste = JSON.stringify(classes.map(x => [x.id, x.rang, x.pts, x.v, x.n, x.d]));
  /* « Pas encore ecrit » : aucune ligne FINIE. Un tournoi de classe a deja sa
     ligne d'annonce (etat 0) ; elle passe a « fini » dans la derniere
     instruction du lot. */
  const pasEcrit = "NOT EXISTS (SELECT 1 FROM tournois WHERE id = ?1 AND etat = 2)";
  const compteur = (cle, condition) => env.DB.prepare(
    "INSERT INTO stats (compte_id, cle, valeur) SELECT json_extract(j.value, '$[0]'), ?3, 1 FROM json_each(?2) j WHERE " + pasEcrit + condition +
    " ON CONFLICT(compte_id, cle) DO UPDATE SET valeur = valeur + 1"
  ).bind(t.id, liste, cle);
  const lot = [];
  /* Sans la table stats, les resultats sont gardes quand meme (sans badges). */
  let stats = true;
  try { await env.DB.prepare("SELECT 1 AS x FROM stats LIMIT 1").first(); } catch (e) { stats = false; }
  if (stats) {
    lot.push(compteur(STAT_TOURNOIS, ""));
    if (classes.length >= PODIUM_MIN) lot.push(compteur(STAT_PODIUMS, " AND json_extract(j.value, '$[1]') <= 3"));
    if (classes.length >= VAINQUEUR_MIN) lot.push(compteur(STAT_VICTOIRES, " AND json_extract(j.value, '$[1]') = 1"));
  }
  lot.push(env.DB.prepare(
    "INSERT OR IGNORE INTO tournois_joueurs (tournoi_id, compte_id, rang, points, v, n, d) " +
    "SELECT ?1, json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[2]'), json_extract(j.value, '$[3]'), json_extract(j.value, '$[4]'), json_extract(j.value, '$[5]') " +
    "FROM json_each(?2) j WHERE " + pasEcrit
  ).bind(t.id, liste));
  lot.push(env.DB.prepare(
    "INSERT INTO tournois (id, debut, cad, groupe_id, etat, joueurs) VALUES (?1, ?2, ?3, ?4, 2, ?5) " +
    "ON CONFLICT(id) DO UPDATE SET etat = 2, joueurs = excluded.joueurs WHERE tournois.etat <> 2"
  ).bind(t.id, t.debut, t.cad, t.groupe || 0, classes.length));
  try {
    const res = await env.DB.batch(lot);
    if (Array.isArray(res) && res.some(x => x && x.success === false)) return false;
    return true;
  } catch (e) { return false; }
}
/* Les compteurs de tournois de ces comptes, pour les badges de l'ecran de
   fin : { numero: [tournois joues, podiums, victoires] }. Vide sans la table. */
export async function tournoiCompteurs(env, ids) {
  const out = {};
  if (!ids || !ids.length) return out;
  try {
    const l = (await env.DB.prepare(
      "SELECT compte_id AS c, cle, valeur AS v FROM stats WHERE compte_id IN (SELECT value FROM json_each(?1)) AND cle IN (?2, ?3, ?4)"
    ).bind(JSON.stringify(ids), STAT_TOURNOIS, STAT_PODIUMS, STAT_VICTOIRES).all()).results || [];
    for (const x of l) {
      const o = out[x.c] || (out[x.c] = [0, 0, 0]);
      o[x.cle === STAT_TOURNOIS ? 0 : x.cle === STAT_PODIUMS ? 1 : 2] = x.v;
    }
  } catch (e) {}
  return out;
}

/* ---------- Effacement ---------- */
/* Suppression d'un compte : ses resultats de tournois partent (ses compteurs
   sont dans stats, que le serveur du compte efface deja). Les autres joueurs
   gardent leur rang. */
export async function tournoisEffacer(env, id) {
  try { await env.DB.prepare("DELETE FROM tournois_joueurs WHERE compte_id = ?1").bind(id).run(); } catch (e) {}
}
/* Menage (au plus une fois par heure, avec celui du compte) : ce qui reste
   d'un compte disparu, et les tournois de plus d'un an avec leurs resultats.
   Les badges gagnes restent. */
export async function tournoisNettoyer(env, now) {
  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM tournois_joueurs WHERE compte_id NOT IN (SELECT id FROM comptes)"),
      env.DB.prepare("DELETE FROM tournois_joueurs WHERE tournoi_id IN (SELECT id FROM tournois WHERE debut < ?1)").bind(now - TOURNOI_GARDE),
      env.DB.prepare("DELETE FROM tournois WHERE debut < ?1").bind(now - TOURNOI_GARDE)
    ]);
  } catch (e) {}
  /* Tournois de classe : une annonce que personne n'a jouee, ce qui reste
     d'une classe supprimee, et les resultats d'un tournoi disparu. A part :
     une base sans les tables des classes ne gene pas le menage ci-dessus. */
  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM tournois WHERE groupe_id <> 0 AND etat = 0 AND debut < ?1").bind(now - 2 * JOUR),
      env.DB.prepare("DELETE FROM tournois WHERE groupe_id <> 0 AND groupe_id NOT IN (SELECT id FROM groupes)"),
      env.DB.prepare("DELETE FROM tournois_joueurs WHERE tournoi_id NOT IN (SELECT id FROM tournois)")
    ]);
  } catch (e) {}
}

/* ---------- Export ---------- */
/* Tout ce que les tournois gardent sur un compte, pour « Exporter mes
   donnees ». null tant que les tables n'existent pas. */
export async function tournoisExporter(env, id) {
  try {
    const l = (await env.DB.prepare(
      "SELECT t.debut, t.joueurs, t.groupe_id AS g, j.rang, j.points, j.v, j.n, j.d FROM tournois_joueurs j JOIN tournois t ON t.id = j.tournoi_id WHERE j.compte_id = ?1 ORDER BY t.debut"
    ).bind(id).all()).results || [];
    return l.map(x => ({ joue_le: new Date(x.debut).toISOString(), sorte: x.g ? "classe" : "public", rang: x.rang, joueurs_classes: x.joueurs, points: x.points, gagnees: x.v, nulles: x.n, perdues: x.d }));
  } catch (e) { return null; }
}

/* ====================== LE TOURNOI DE CLASSE ======================
   Decisions d'Alexandre (cahier 2.5, puis QCM du 01/12, « A partout ») :
   - ouvert aux seuls membres d'une classe ou d'un club, lance par
     l'enseignant, maintenant ou a une heure choisie ; meme arene, aucun
     inconnu ; les eleves proteges y entrent (leur fiche privee ne ferme que
     les tournois publics) ;
   - cadences : Blitz 3+2, Blitz 5+3, Rapide 10+5 ; duree : 20, 30, 45 ou 60
     minutes, et l'enseignant peut terminer avant l'heure ;
   - les parties comptent pour l'Elo, comme toute partie entre membres ; les
     quatre badges des tournois, memes compteurs, memes seuils ;
   - l'enseignant suit sans jouer, et peut entrer s'il le veut ;
   - un seul tournoi annonce ou en cours par classe, programme 7 jours a
     l'avance au plus, 3 lances par jour et par classe ;
   - le classement n'est lu que par la classe et son enseignant ;
   - pas de notification ;
   - un plafond pour tout le site : 300 « places » par jour, 150 le samedi et
     le dimanche (une place = un membre de la classe pour 30 minutes). C'est
     la moitie de ce que l'offre gratuite de Cloudflare laisse ecrire par
     jour, et la moitie de cela les jours ou le tournoi public peut prendre
     l'autre moitie.
   Une ANNONCE est ecrite dans tournois au lancement (etat 0, colonne duree en
   minutes) : c'est elle que lisent « Mes classes » et « Ma classe ». Aucun
   texte libre : un tournoi de classe n'a pas de nom. */
export const CLASSE_ID = /^c[a-z2-9]{12}$/;          /* « c » puis l'identifiant d'une partie */
export const CLASSE_CADENCES = [9, 1, 10];           /* Blitz 3+2, Blitz 5+3, Rapide 10+5 (numeros de CADENCES, worker-parties/index.js) */
export const CLASSE_DUREES = [20, 30, 45, 60];       /* minutes */
export const CLASSE_DELAI = 3 * MIN;                 /* « maintenant » : la premiere partie part 3 minutes apres, le temps que chacun entre */
export const CLASSE_AVANCE = 7 * JOUR;               /* programme au plus 7 jours a l'avance */
export const CLASSE_PAR_JOUR = 3;                    /* tournois lances par classe en 24 heures */
export const CLASSE_PLACES = 300;                    /* places par jour pour tout le site... */
export const CLASSE_PLACES_WEEKEND = 150;            /* ...et le samedi et le dimanche (jour du temps universel) */
export const CLASSE_PLACES_MIN = 10;                 /* une classe encore presque vide compte pour dix */
export const CLASSE_TOP = 101;                       /* le classement part en entier : 100 membres et l'enseignant */

const classeTournoi = l => ({
  id: l.id, debut: l.debut, fin: l.debut + l.duree * MIN, inscription: l.debut - TOURNOI_INSCRIPTION, cad: l.cad, duree: l.duree,
  groupe: l.g, prof: l.prof, sorte: l.sorte, etat: l.etat, joueurs: l.joueurs
});
/* L'annonce d'un tournoi de classe, ou null s'il n'existe pas. Leve une
   erreur si la base ne repond pas : l'appelant ne laisse alors entrer
   personne. */
export async function tournoiClasseLire(env, id) {
  if (typeof id !== "string" || !CLASSE_ID.test(id)) return null;
  const l = await env.DB.prepare(
    "SELECT t.id, t.debut, t.cad, t.duree, t.groupe_id AS g, t.etat, t.joueurs, g.prof, g.sorte FROM tournois t JOIN groupes g ON g.id = t.groupe_id WHERE t.id = ?1 AND t.groupe_id <> 0"
  ).bind(id).first();
  return l ? classeTournoi(l) : null;
}
/* Ce que ce compte est pour ce tournoi : "prof" (l'enseignant de la classe),
   "membre", ou "" (ni l'un ni l'autre : il n'entre pas, et le tournoi
   n'existe pas pour lui). Leve une erreur si la base ne repond pas. */
export async function tournoiClasseRole(env, t, id) {
  if (t.prof === id) return "prof";
  if (!(await env.DB.prepare("SELECT 1 AS x FROM groupes_membres WHERE groupe_id = ?1 AND compte_id = ?2").bind(t.groupe, id).first())) return "";
  return (await tournoiClubFerme(env, t, id)) ? "" : "membre";
}
/* Le tournoi d'un CLUB est ferme aux eleves d'une Classe (2026-12-03) : un
   Club ne relie personne, et partout ailleurs sur le site un eleve protege ne
   joue qu'avec sa classe. Il n'y entre pas, n'en voit pas la carte, et en sort
   s'il rejoint une Classe en cours de route (tournoiClasseSortis). Vrai aussi
   pour celui qui a cree le club : il peut le regarder, pas y jouer. Leve une
   erreur si la base ne repond pas : l'appelant ne laisse alors entrer
   personne. */
export async function tournoiClubFerme(env, t, id) {
  return t.sorte === 2 && (await protegeSur(env, id));
}
/* En cours de tournoi : parmi ces comptes, ceux qui ne sont plus de la classe
   (ils l'ont quittee, l'enseignant les a retires, compte supprime). Une
   fiche privee ne fait sortir personne : c'est le tournoi des eleves
   proteges. Dans le tournoi d'un Club, celui qui est devenu eleve d'une
   Classe sort aussi (voir tournoiClubFerme). Rend un Set, ou null si la base
   ne repond pas. */
export async function tournoiClasseSortis(env, groupe, ids) {
  ids = Array.from(new Set((ids || []).filter(Number.isInteger)));
  if (!ids.length) return new Set();
  try {
    const gardes = new Set(((await env.DB.prepare(
      "SELECT c.id FROM comptes c WHERE c.id IN (SELECT value FROM json_each(?1)) AND (" +
      "EXISTS (SELECT 1 FROM groupes g WHERE g.id = ?2 AND g.prof = c.id) OR EXISTS (SELECT 1 FROM groupes_membres m WHERE m.groupe_id = ?2 AND m.compte_id = c.id)) " +
      "AND NOT (EXISTS (SELECT 1 FROM groupes g WHERE g.id = ?2 AND g.sorte = 2) AND EXISTS (SELECT 1 FROM groupes_membres m JOIN groupes x ON x.id = m.groupe_id WHERE m.compte_id = c.id AND x.sorte = 1))"
    ).bind(JSON.stringify(ids), groupe).all()).results || []).map(x => x.id));
    return new Set(ids.filter(i => !gardes.has(i)));
  } catch (e) { return null; }
}
/* Le plafond du site pour le jour (temps universel) d'un instant. */
export function classePlaces(ms) {
  const j = new Date(ms).getUTCDay();
  return j === 6 || j === 0 ? CLASSE_PLACES_WEEKEND : CLASSE_PLACES;
}
/* Lancer : l'annonce est ecrite, tous les plafonds dans l'insertion elle-meme
   (deux envois simultanes ne passent pas entre les mailles).
   d : { id, g groupe, prof, debut, cad, duree }.
   Rend "" si le tournoi est annonce, sinon pourquoi il ne l'est pas :
   "groupe" (pas l'enseignant de ce groupe), "deja" (un tournoi est annonce ou
   en cours), "trop" (3 en 24 heures), "plein" (plus de place ce jour-la sur
   le site), "indisponible" (base en panne, ou colonne duree absente). */
export async function tournoiClasseCreer(env, d, now) {
  const jour = Math.floor(d.debut / JOUR) * JOUR;
  const membres = "(SELECT COUNT(*) FROM groupes_membres m WHERE m.groupe_id = ";
  const dejaSql = "EXISTS (SELECT 1 FROM tournois x WHERE x.groupe_id = ?5 AND x.etat = 0 AND x.debut + x.duree * 60000 > ?7)";
  const tropSql = "(SELECT COUNT(*) FROM tournois x WHERE x.groupe_id = ?5 AND x.debut > ?2 - 86400000 AND x.debut < ?2 + 86400000) >= ?8";
  /* Minutes de jeu promises ce jour-la sur tout le site, ce tournoi compris. */
  const pleinSql = "(SELECT COALESCE(SUM(MAX(?11, " + membres + "x.groupe_id)) * x.duree), 0) FROM tournois x WHERE x.groupe_id <> 0 AND x.debut >= ?9 AND x.debut < ?9 + 86400000) " +
    "+ MAX(?11, " + membres + "?5)) * ?4 > ?10 * 30";
  const lier = sql => env.DB.prepare(sql).bind(d.id, d.debut, d.cad, d.duree, d.g, d.prof, now, CLASSE_PAR_JOUR, jour, classePlaces(d.debut), CLASSE_PLACES_MIN);
  try {
    const fait = await lier(
      "INSERT INTO tournois (id, debut, cad, groupe_id, etat, joueurs, duree) SELECT ?1, ?2, ?3, g.id, 0, 0, ?4 FROM groupes g " +
      "WHERE g.id = ?5 AND g.prof = ?6 AND NOT " + dejaSql + " AND NOT " + tropSql + " AND NOT (" + pleinSql + ") RETURNING id"
    ).first();
    if (fait) return "";
    const p = await lier(
      "SELECT EXISTS (SELECT 1 FROM groupes g WHERE g.id = ?5 AND g.prof = ?6) AS prof, " + dejaSql + " AS deja, " + tropSql + " AS trop, (" + pleinSql + ") AS plein, ?1 AS a, ?3 AS b"
    ).first();
    if (!p || !p.prof) return "groupe";
    return p.deja ? "deja" : p.trop ? "trop" : p.plein ? "plein" : "indisponible";
  } catch (e) { return "indisponible"; }
}
/* Annuler, avant le debut : l'annonce disparait. Sert aussi quand personne
   n'a joue : rien n'est garde. Rend true si elle a ete effacee. */
export async function tournoiClasseAnnuler(env, id) {
  try { return !!(await env.DB.prepare("DELETE FROM tournois WHERE id = ?1 AND groupe_id <> 0 AND etat = 0 RETURNING id").bind(id).first()); } catch (e) { return false; }
}
/* Terminer avant l'heure : la duree de l'annonce est ramenee a ce qui a ete
   joue (en minutes entieres, arrondies vers le bas : l'annonce ne doit plus
   compter comme « en cours »), pour que la classe puisse en lancer un autre
   et que les listes disent vrai. La ligne peut deja etre « finie » : sans
   partie en cours, l'arene arrete et garde le classement dans le meme geste. */
export async function tournoiClasseRaccourcir(env, id, now) {
  try {
    await env.DB.prepare("UPDATE tournois SET duree = MAX(0, MIN(duree, CAST((?2 - debut) / 60000 AS INTEGER))) WHERE id = ?1 AND groupe_id <> 0").bind(id, now).run();
  } catch (e) {}
}
/* Ce que « Mes classes » et « Ma classe » montrent : pour ces classes, le
   tournoi annonce ou en cours (un par classe au plus), et les derniers
   tournois finis, avec le rang du compte s'il y a joue.
   Rend { numero de classe: { cours: {...} ou null, finis: [...] } }.
   Vide sans les tables ou sans la colonne duree : pas de tournoi a montrer. */
export async function tournoisClasseListe(env, groupes, compte, now, finis) {
  const out = {};
  groupes = Array.from(new Set((groupes || []).filter(Number.isInteger)));
  for (const g of groupes) out[g] = { cours: null, finis: [] };
  if (!groupes.length) return out;
  try {
    const j = JSON.stringify(groupes);
    /* Annonce ou en cours : jusqu'a la fin de la prolongation, pour que
       l'ecran de fin se retrouve ; ensuite la ligne est finie ou effacee. */
    for (const l of ((await env.DB.prepare(
      "SELECT id, debut, cad, duree, groupe_id AS g FROM tournois WHERE groupe_id IN (SELECT value FROM json_each(?1)) AND etat = 0 AND debut + duree * 60000 + ?3 > ?2 ORDER BY debut DESC"
    ).bind(j, now, TOURNOI_PROLONGATION).all()).results || [])) {
      out[l.g].cours = { id: l.id, debut: l.debut, fin: l.debut + l.duree * MIN, inscription: l.debut - TOURNOI_INSCRIPTION, cad: l.cad };
    }
    /* Le tournoi d'un club reste cache a un eleve d'une Classe (tournoiClubFerme),
       sauf s'il a cree ce club : il le lance et le regarde. Une requete de
       plus, seulement quand il y a une carte a montrer. */
    if (groupes.some(g => out[g].cours)) {
      for (const l of ((await env.DB.prepare(
        "SELECT g.id FROM groupes g WHERE g.id IN (SELECT value FROM json_each(?1)) AND g.sorte = 2 AND g.prof <> ?2 " +
        "AND EXISTS (SELECT 1 FROM groupes_membres m JOIN groupes x ON x.id = m.groupe_id WHERE m.compte_id = ?2 AND x.sorte = 1)"
      ).bind(j, compte).all()).results || [])) out[l.id].cours = null;
    }
    if (finis > 0) {
      for (const l of ((await env.DB.prepare(
        "SELECT t.id, t.debut, t.cad, t.duree, t.joueurs, t.groupe_id AS g, (SELECT rang FROM tournois_joueurs WHERE tournoi_id = t.id AND compte_id = ?2) AS rang " +
        "FROM tournois t WHERE t.groupe_id IN (SELECT value FROM json_each(?1)) AND t.etat = 2 ORDER BY t.debut DESC LIMIT ?3"
      ).bind(j, compte, 4 * finis * groupes.length).all()).results || [])) {
        if (out[l.g].finis.length < finis) out[l.g].finis.push({ id: l.id, debut: l.debut, cad: l.cad, duree: l.duree, joueurs: l.joueurs, rang: l.rang || 0 });
      }
    }
  } catch (e) {}
  return out;
}
