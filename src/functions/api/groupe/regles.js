/* chang64 - classes et clubs : les regles (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Ce fichier ne sert aucune adresse (il n'exporte pas onRequest) : il tient
 * ce que les classes changent AILLEURS, pour que la meme regle soit lue par
 * les trois serveurs qui en ont besoin :
 *   - le serveur des classes  (functions/api/groupe/[[route]].js) ;
 *   - le serveur du compte    (functions/api/compte/[[route]].js) : fiche,
 *     duels, fiche privee, suppression, export, synchronisation ;
 *   - le serveur des parties  (worker-parties/index.js) : invitations et
 *     adversaire au hasard.
 * Il n'importe rien et ne demande que la base (env.DB).
 *
 * Les decisions d'Alexandre (QCM du 28/11 et du 30/11) :
 *   - dans une CLASSE (sorte 1), l'eleve est « protege » : sa fiche privee
 *     s'allume en entrant et reste verrouillee tant qu'il y est ; ses
 *     camarades et son enseignant comptent comme des amis (invitations,
 *     fiche) ; pas d'adversaire au hasard ; et lui-meme n'invite que ses
 *     amis deja faits, ses camarades et son enseignant, sans se faire de
 *     nouvel ami tant qu'il est dans la classe ;
 *   - dans un CLUB (sorte 2), rien d'automatique : ni fiche privee, ni
 *     « comme des amis » ;
 *   - l'enseignant ne voit que des chiffres : le releve ci-dessous.
 *
 * Tant que les tables n'existent pas dans la base, tout repond « personne
 * n'est dans une classe », sans erreur : le reste du site ne doit jamais
 * souffrir de ce fichier. */

export const SORTE_CLASSE = 1, SORTE_CLUB = 2;
export const GROUPES_PAR_PROF = 10;     /* classes ou clubs crees par un meme compte */
export const MEMBRES_CLASSE = 40;       /* eleves par classe */
export const MEMBRES_CLUB = 100;        /* membres par club */
export const GROUPES_PAR_MEMBRE = 3;    /* classes ou clubs rejoints par un meme compte */
export const EPREUVES_EN_COURS = 3;     /* par classe */
const JOUR = 864e5;
export const EPREUVE_GARDE = 60 * JOUR; /* une epreuve est effacee 60 jours apres sa fin (comme les duels) */
export const GROUPE_INACTIF = 365 * JOUR; /* une classe sans activite pendant un an est effacee */

/* ---------- Qui est protege, qui est lie a qui ---------- */

/* Vrai si le compte est eleve d'au moins une Classe : fiche privee
   verrouillee, pas d'adversaire au hasard. */
export async function protege(env, id) {
  try {
    return !!(await env.DB.prepare(
      "SELECT 1 AS x FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id WHERE m.compte_id = ?1 AND g.sorte = 1 LIMIT 1"
    ).bind(id).first());
  } catch (e) { return false; }
}

/* Vrai si une Classe relie les deux comptes : ils y sont camarades, ou l'un
   en est l'enseignant et l'autre un eleve. C'est le « comme des amis » des
   classes ; un Club ne relie personne. Les blocages restent au-dessus : un
   membre bloque reste bloque, camarade ou non (verifie par l'appelant). */
export async function lies(env, a, b) {
  if (a === b) return false;
  try {
    return !!(await env.DB.prepare(
      "SELECT 1 AS x FROM groupes g JOIN groupes_membres m ON m.groupe_id = g.id WHERE g.sorte = 1 AND (" +
      "(m.compte_id = ?1 AND (g.prof = ?2 OR EXISTS (SELECT 1 FROM groupes_membres n WHERE n.groupe_id = g.id AND n.compte_id = ?2))) " +
      "OR (m.compte_id = ?2 AND g.prof = ?1)) LIMIT 1"
    ).bind(a, b).first());
  } catch (e) { return false; }
}

/* Ce que l'eleve d'une Classe peut faire de lui-meme (choix d'Alexandre du
   30/11) : tant qu'il y est, il n'envoie duel et invitation a une partie qu'a
   ses amis deja faits, a ses camarades et a son enseignant. Vrai si « de »
   est protege et que « a » n'est rien de tout cela : le geste est alors
   refuse. Ses amis d'avant restent ses amis ; sa liste d'amis, elle, ne
   grandit pas pendant la classe (serveur du compte, rAmiAjouter), pour que
   rien ne survive a la classe. Un membre qui n'est dans aucune Classe n'est
   jamais concerne. */
export async function horsDeSaClasse(env, de, a) {
  if (!(await protege(env, de))) return false;
  try { if (await env.DB.prepare("SELECT 1 AS x FROM amis WHERE compte_id = ?1 AND ami_id = ?2").bind(de, a).first()) return false; } catch (e) {}
  return !(await lies(env, de, a));
}

/* ---------- Le releve que voit l'enseignant ---------- */
/* Calcule a la synchronisation de l'eleve, a partir de ce que son navigateur
   envoie (comme chiffres() pour les tableaux) : inverifiable, donc borne.
   L'enseignant ne recoit jamais la progression elle-meme, seulement ceci :
     { s: lundi de la semaine du calcul (AAAA-MM-JJ),
       a: [[chapitre, etapes reussies, parties perdues contre le boss], ...]
          ou l'eleve en est dans Apprendre (« debut » = Je debute) ;
       o: [chapitre, ...] chapitres ouverts d'office (test de placement) ;
       p: [jouees, gagnees, nulles, perdues] parties de la semaine, lues dans
          « Tes parties » (ordinateur, direct, correspondance ; 30 au plus) ;
       t: [[theme, exercices rates], ...] themes des exercices rates dans les
          30 derniers jours et pas encore reussis depuis, 8 au plus }
   AUCUN TEXTE LIBRE (regle d'Alexandre : jamais de texte libre entre
   membres). Le releve ne porte que des nombres et des identifiants pris dans
   deux listes fermees, tenues ici : les chapitres d'Apprendre et les themes
   d'exercices du site. Tout autre nom envoye par le navigateur de l'eleve
   est ecarte : le releve ne peut pas transporter un texte d'eleve jusqu'a
   l'enseignant, meme court, meme ecrit avec des tirets. L'ecran filtre aussi,
   mais la regle ne repose pas sur lui.
   Les themes du site sont des noms anglais avec des espaces (« Mate in one »,
   « Back-rank mate », « Knight fork »...) : themeCle les ramene a un
   identifiant (« mate-in-one », « back-rank-mate », « knight-fork »), que
   l'ecran compare a ses propres themes passes par la meme fonction.

   LES DEUX LISTES SUIVENT LE SITE. tests/check_groupes_serveur.js les compare
   au plan des chapitres (chemin/plan.json) et aux themes de la banque
   (data/theme-levels.json), et echoue si un nom manque ou n'existe plus :
   ajouter un chapitre ou un theme au site demande de l'ajouter ici, sinon le
   tableau de l'enseignant ne le montrerait pas. */
export const CHAPITRES_CONNUS = ["debut", "regles", "securite", "mats", "menaces", "clouer", "ouverture", "finales", "mat2", "decouverte", "detourner", "surcharge", "motifs", "actives", "echanges", "planifier", "mattour", "roipions", "contrepion", "blancs", "noirs", "parer", "sauver", "intermediaire", "revue", "calculer", "conclure", "attaque", "bonnespieces", "faiblesses", "prophylaxie", "tours", "pionpasse", "damepion", "matsrares", "attirer", "tourner", "bout", "pendule", "makruk", "histoire"];
export const THEMES_CONNUS = ["Mate in one", "Double attack", "Skewer", "Winning move", "Knight fork", "Back-rank mate", "Mate in two", "Winning capture", "Deflection", "Quiet move", "Pin", "Pawn fork", "Mate in three"];
export const themeCle = t => (typeof t === "string" && t.length <= 60 ? t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "");
const CHAPITRES = new Set(CHAPITRES_CONNUS), THEMES = new Set(THEMES_CONNUS.map(themeCle));
const RELEVE_CHAPITRES = 40, RELEVE_THEMES = 8, RELEVE_ERREURS_JOURS = 30;
const objet = x => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const liste = x => (Array.isArray(x) ? x : []);
export function lundi(ms) {
  const d = new Date(ms);
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const etapes = f => Math.min(99, new Set(liste(f).filter(k => Number.isInteger(k) && k >= 0 && k < 200)).size);
export function releveCalculer(donnees, now) {
  const d = objet(donnees), sem = lundi(now), debutSem = Date.parse(sem + "T00:00:00Z");
  /* Apprendre. */
  const a = [], chemin = objet(d.chemin), c = objet(chemin.c);
  if (Array.isArray(objet(d.debut).f)) a.push(["debut", etapes(d.debut.f), 0]);
  for (const id of Object.keys(c)) {
    if (a.length >= RELEVE_CHAPITRES) break;
    if (!CHAPITRES.has(id) || id === "debut") continue;
    const s = objet(c[id]);
    a.push([id, etapes(s.f), Number.isInteger(s.b) && s.b > 0 ? Math.min(9, s.b) : 0]);
  }
  const o = Array.from(new Set(liste(chemin.o).filter(x => typeof x === "string" && CHAPITRES.has(x)))).slice(0, RELEVE_CHAPITRES);
  /* Parties de la semaine. */
  const p = [0, 0, 0, 0];
  for (const g of liste(d.games).slice(0, 60)) {
    if (!g || typeof g !== "object" || !Number.isFinite(g.t) || g.t < debutSem || g.t > now + JOUR) continue;
    p[0]++;
    if (g.r === "win") p[1]++; else if (g.r === "draw") p[2]++; else if (g.r === "loss") p[3]++;
  }
  /* Themes rates. */
  const vus = new Map(), depuis = now - RELEVE_ERREURS_JOURS * JOUR;
  for (const m of liste(objet(d.progress).mistakeQueue).slice(-300)) {
    if (!m || typeof m !== "object" || typeof m.theme !== "string") continue;
    const th = themeCle(m.theme);
    if (!THEMES.has(th) || !Number.isFinite(m.ts) || m.ts < depuis || m.ts > now + JOUR) continue;
    vus.set(th, (vus.get(th) || 0) + 1);
  }
  const t = Array.from(vus).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, RELEVE_THEMES).map(x => [x[0], Math.min(99, x[1])]);
  return JSON.stringify({ s: sem, a, o, p, t });
}
/* Relit un releve garde ; null s'il est vide ou illisible. Il repasse par les
   memes listes fermees et les memes bornes qu'a l'ecriture : ce qui sort vers
   l'enseignant (tableau) ou vers le membre (export) ne contient que des
   nombres et des noms connus, meme si la ligne gardee avait ete abimee, ou
   ecrite avant qu'un chapitre ou un theme ne quitte le site. */
export function releveLire(texte) {
  if (typeof texte !== "string" || !texte) return null;
  const nb = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);
  try {
    const r = JSON.parse(texte);
    if (!(r && typeof r === "object" && !Array.isArray(r) && typeof r.s === "string" && Array.isArray(r.a) && Array.isArray(r.o) && Array.isArray(r.p) && Array.isArray(r.t))) return null;
    return {
      s: /^\d{4}-\d{2}-\d{2}$/.test(r.s) ? r.s : "",
      a: r.a.filter(x => Array.isArray(x) && CHAPITRES.has(x[0])).slice(0, RELEVE_CHAPITRES).map(x => [x[0], nb(x[1], 99), nb(x[2], 9)]),
      o: r.o.filter(x => CHAPITRES.has(x)).slice(0, RELEVE_CHAPITRES),
      p: [0, 1, 2, 3].map(i => nb(r.p[i], 99)),
      t: r.t.filter(x => Array.isArray(x) && THEMES.has(x[0])).slice(0, RELEVE_THEMES).map(x => [x[0], nb(x[1], 99)])
    };
  } catch (e) { return null; }
}
/* Apres une synchronisation reussie : le releve du membre est refait, dans
   chacune de ses classes. Une seule instruction : pour qui n'est dans aucune
   classe, elle ne trouve aucune ligne et n'ecrit rien ; un releve inchange
   n'est pas reecrit non plus. */
export async function releveNoter(env, id, donnees, now) {
  try {
    await env.DB.prepare("UPDATE groupes_membres SET releve = ?2 WHERE compte_id = ?1 AND releve <> ?2").bind(id, releveCalculer(donnees, now)).run();
  } catch (e) {}
}

/* ---------- Effacement ---------- */
/* Les instructions qui effacent les groupes choisis par « condition » (une
   condition SQL sur la table groupes, parametres ?1...), avec tout ce qui en
   depend, dans l'ordre : resultats, epreuves, membres, groupes. A passer a
   env.DB.batch : ou tout part, ou rien. */
export function groupesEffacerSql(env, condition, ...parametres) {
  const g = "(SELECT id FROM groupes WHERE " + condition + ")";
  return [
    "DELETE FROM epreuves_resultats WHERE epreuve_id IN (SELECT id FROM epreuves WHERE groupe_id IN " + g + ")",
    "DELETE FROM epreuves WHERE groupe_id IN " + g,
    "DELETE FROM groupes_membres WHERE groupe_id IN " + g,
    "DELETE FROM groupes WHERE " + condition
  ].map(sql => env.DB.prepare(sql).bind(...parametres));
}
/* Un membre sort d'un groupe (il le quitte, ou l'enseignant le retire) : son
   appartenance et ses resultats aux epreuves de ce groupe partent ensemble.
   L'enseignant ne voit plus rien de lui. */
export function membreSortirSql(env, groupe, compte) {
  return [
    env.DB.prepare("DELETE FROM epreuves_resultats WHERE compte_id = ?2 AND epreuve_id IN (SELECT id FROM epreuves WHERE groupe_id = ?1)").bind(groupe, compte),
    env.DB.prepare("DELETE FROM groupes_membres WHERE groupe_id = ?1 AND compte_id = ?2").bind(groupe, compte)
  ];
}
/* Tournois de classe (2026-12, tables tournois et tournois_joueurs) : ils
   suivent la classe. A part des lots ci-dessus, et sans jamais lever
   d'erreur : une base sans ces tables ne doit empecher ni de quitter une
   classe ni de la supprimer (le menage des tournois rattrape ce qui
   resterait, functions/api/tournoi/regles.js).
   - les groupes choisis par « condition » disparaissent : leurs tournois et
     tous leurs resultats partent ; a appeler AVANT d'effacer les groupes ;
   - un membre sort d'un groupe : ses resultats aux tournois de ce groupe
     partent, comme ses resultats d'epreuves. Les badges gagnes restent. */
export async function tournoisGroupesEffacer(env, condition, ...parametres) {
  const g = "(SELECT id FROM groupes WHERE " + condition + ")";
  try {
    await env.DB.batch([
      "DELETE FROM tournois_joueurs WHERE tournoi_id IN (SELECT id FROM tournois WHERE groupe_id <> 0 AND groupe_id IN " + g + ")",
      "DELETE FROM tournois WHERE groupe_id <> 0 AND groupe_id IN " + g
    ].map(sql => env.DB.prepare(sql).bind(...parametres)));
  } catch (e) {}
}
export async function tournoisMembreEffacer(env, groupe, compte) {
  try {
    await env.DB.prepare("DELETE FROM tournois_joueurs WHERE compte_id = ?2 AND tournoi_id IN (SELECT id FROM tournois WHERE groupe_id = ?1 AND groupe_id <> 0)").bind(groupe, compte).run();
  } catch (e) {}
}
/* Suppression d'un compte : ses appartenances, ses resultats d'epreuves, et
   les groupes dont il est l'enseignant (avec leurs membres, leurs epreuves et
   tous leurs resultats). Les comptes de ses eleves restent a eux ; leur fiche
   reste privee, mais plus rien ne la verrouille. */
export async function groupesEffacer(env, id) {
  await tournoisGroupesEffacer(env, "prof = ?1", id);
  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM epreuves_resultats WHERE compte_id = ?1").bind(id),
      env.DB.prepare("DELETE FROM groupes_membres WHERE compte_id = ?1").bind(id)
    ].concat(groupesEffacerSql(env, "prof = ?1", id)));
  } catch (e) {}
}
/* Menage (au plus une fois par heure, avec celui du compte) : ce qui reste
   d'un compte disparu, les epreuves finies depuis 60 jours, les classes sans
   activite depuis un an. */
export async function groupesNettoyer(env, now) {
  await tournoisGroupesEffacer(env, "prof NOT IN (SELECT id FROM comptes) OR vu < ?1", now - GROUPE_INACTIF);
  try {
    await env.DB.batch(
      groupesEffacerSql(env, "prof NOT IN (SELECT id FROM comptes) OR vu < ?1", now - GROUPE_INACTIF).concat([
        env.DB.prepare("DELETE FROM groupes_membres WHERE compte_id NOT IN (SELECT id FROM comptes)"),
        env.DB.prepare("DELETE FROM epreuves_resultats WHERE compte_id NOT IN (SELECT id FROM comptes) OR epreuve_id IN (SELECT id FROM epreuves WHERE fin < ?1)").bind(now - EPREUVE_GARDE),
        env.DB.prepare("DELETE FROM epreuves WHERE fin < ?1").bind(now - EPREUVE_GARDE)
      ]));
  } catch (e) {}
}

/* ---------- Export ---------- */
/* Tout ce que les classes gardent sur un compte, pour « Exporter mes
   donnees ». null tant que les tables n'existent pas. */
export async function groupesExporter(env, id) {
  const date = t => new Date(t).toISOString(), sorte = s => (s === SORTE_CLASSE ? "classe" : "club");
  try {
    const tout = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
    const crees = await tout("SELECT g.id, g.sorte, g.code, g.ouvert, g.cree, g.vu, (SELECT COUNT(*) FROM groupes_membres WHERE groupe_id = g.id) AS n FROM groupes g WHERE g.prof = ?1 ORDER BY g.cree", id);
    const lancees = await tout("SELECT e.groupe_id AS g, e.exos, e.cree, e.fin FROM epreuves e WHERE e.groupe_id IN (SELECT id FROM groupes WHERE prof = ?1) ORDER BY e.cree", id);
    const rejoints = await tout("SELECT g.sorte, c.pseudo AS prof, m.cree, m.releve FROM groupes_membres m JOIN groupes g ON g.id = m.groupe_id JOIN comptes c ON c.id = g.prof WHERE m.compte_id = ?1 ORDER BY m.cree", id);
    /* Tournois de classe lances (2026-12) : date, duree, cadence, joueurs classes. Ses propres
       resultats de tournoi sont dans la rubrique « tournois » de l'export (tournoi/regles.js). */
    let tournois = [];
    try { tournois = await tout("SELECT groupe_id AS g, debut, cad, duree, etat, joueurs FROM tournois WHERE groupe_id IN (SELECT id FROM groupes WHERE prof = ?1) ORDER BY debut", id); } catch (e) {}
    const resultats = await tout("SELECT e.exos, e.fin, r.r, r.t, r.cree FROM epreuves_resultats r JOIN epreuves e ON e.id = r.epreuve_id WHERE r.compte_id = ?1 ORDER BY r.cree", id);
    return {
      crees: crees.map(g => ({
        sorte: sorte(g.sorte), code: g.code, inscriptions_ouvertes: g.ouvert === 1, cree_le: date(g.cree), derniere_activite: date(g.vu), membres: g.n,
        epreuves_lancees: lancees.filter(e => e.g === g.id).map(e => ({ lancee_le: date(e.cree), fin: date(e.fin), exercices: e.exos })),
        tournois_lances: tournois.filter(x => x.g === g.id).map(x => ({ debut: date(x.debut), minutes: x.duree, cadence: x.cad, fini: x.etat === 2, joueurs_classes: x.joueurs }))
      })),
      rejoints: rejoints.map(g => ({ sorte: sorte(g.sorte), enseignant: g.prof, depuis_le: date(g.cree), releve_vu_par_l_enseignant: releveLire(g.releve) })),
      resultats_d_epreuves: resultats.map(r => ({ joue_le: date(r.cree), fin_de_l_epreuve: date(r.fin), exercices: r.exos, resultat: r.r, secondes: r.t }))
    };
  } catch (e) { return null; }
}
