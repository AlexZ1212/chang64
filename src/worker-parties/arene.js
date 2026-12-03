/* chang64 - tournois du week-end : l'arene (2026-11-30, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Une arene est une salle d'attente qui dure 30 minutes et compte les points
 * (cahier des charges de la phase 4, partie 2 ; decisions d'Alexandre des
 * 28/11 et 30/11, rappelees dans functions/api/tournoi/regles.js). Chaque
 * partie reste une Partie ordinaire (index.js), creee par l'arene avec ses
 * deux joueurs deja assis ; a sa fin, elle previent l'arene, en plus d'ecrire
 * l'Elo et les compteurs comme toute partie entre membres.
 *
 * Routes servies par le Worker (index.js les confie a areneRepondre) :
 *   GET /api/partie/tournoi            la carte : prochain tournoi, pourquoi je
 *                                      n'y entre pas, l'arene s'il y en a une
 *   GET /api/partie/tournoi-ws?id=     (WebSocket) entrer et rester dans l'arene
 *
 * Tournoi de classe (2026-12, QCM d'Alexandre du 01/12) : la meme arene,
 * ouverte aux seuls membres d'une classe et a son enseignant. Ses heures
 * viennent d'une annonce ecrite par l'enseignant (table tournois) au lieu du
 * calendrier ; ses regles d'entree sont en bas de regles.js.
 *   GET  /api/partie/tournoi-classe[?id=]   ouvert ou non ; ou en est ce tournoi
 *   POST /api/partie/tournoi-classe         {g, quand, cad, duree} l'enseignant lance
 *   POST /api/partie/tournoi-classe-fin     {id} il annule (avant le debut) ou termine
 *   GET  /api/partie/tournoi-ws?id=c...     entrer ; &voir=1 : l'enseignant regarde
 *
 * Messages recus sur le fil (JSON) : {t:"pause"} {t:"reprise"} {t:"sortir"} ;
 *   le texte "ping" recoit "pong" sans reveiller l'objet.
 * Message envoye : {t:"arene", ...} (voir vueCommune et vueMoi), ou
 *   {t:"erreur", e:"limite"}.
 *
 * L'objet de l'arene s'appelle « arene-<id du tournoi> ». C'est un objet de
 * la meme famille que les parties (meme classe, meme espace : aucune
 * migration a declarer chez Cloudflare) ; la classe Partie lui confie tout ce
 * qui commence par « /arene- », ses fils (marques a: 1) et ses reveils.
 *
 * Aucune horloge a surveiller : l'arene nait a la premiere inscription (dix
 * minutes avant le debut au plus tot) et pose elle-meme ses reveils. Personne
 * ne s'inscrit : rien n'existe, rien n'est ecrit.
 *
 * Economie (offre gratuite de Cloudflare, voir le compte rendu) :
 * - un joueur = une ligne, reecrite seulement quand il change (inscription,
 *   appariement, resultat, pause) ; rien dans la base D1 avant la fin ;
 * - le classement part au plus une fois toutes les 2 secondes, le meme texte
 *   pour tous, suivi de la part de chacun ;
 * - au plus 15 parties creees par reveil (un appel ne peut pas en ouvrir
 *   des centaines) : un gros tournoi demarre en quelques reveils rapproches ;
 * - un reveil n'est pose que s'il doit sonner plus tot que celui qui attend.
 *
 * Tout ce que fait l'arene passe par une file (serie) : deux evenements ne se
 * melangent jamais, meme quand l'un attend la base ou une partie. */
import { rappelLire, cleSiPret } from "./notifs.js";
import {
  tournoiParId, tournoisAutour, tournoiFerme, tournoiSortis, tournoiBlocages, classer, tournoiEcrire, tournoiCompteurs,
  TOURNOI_MAX, TOURNOI_PROLONGATION, TOURNOI_ARENE_GARDE, TOURNOI_INSCRIPTION, POINTS, VAINQUEUR_MIN, PODIUM_MIN,
  tournoiClasseLire, tournoiClasseRole, tournoiClubFerme, tournoiClasseSortis, tournoiClasseCreer, tournoiClasseAnnuler, tournoiClasseRaccourcir,
  CLASSE_ID, CLASSE_CADENCES, CLASSE_DUREES, CLASSE_DELAI, CLASSE_AVANCE, CLASSE_TOP
} from "../functions/api/tournoi/regles.js";

export const PREMIER_COUP_TOURNOI = 30e3;  /* premier coup de chacun, sinon defaite (une minute en partie ordinaire) */
const REPOS = 5e3;                 /* entre deux parties : « prochaine partie dans 5 s » */
const TIC = 3e3;                   /* tant que des joueurs libres attendent, on reessaie d'apparier */
const REVANCHE_ATTENTE = 20e3;     /* jamais deux fois de suite le meme adversaire, sauf s'ils attendent tous deux depuis 20 s */
const DIFFUSION = 2e3;             /* le classement part au plus une fois toutes les 2 secondes */
const PAIRES_PAR_PASSAGE = 15;     /* parties creees par reveil */
const ABSENCES_PAUSE = 2;          /* premiers coups non joues de suite avant la pause d'office */
const GESTE = 2e3;                 /* pause, reprise : un geste toutes les 2 secondes par fil */
const TOP = 20;                    /* lignes du classement envoyees a tous */
const SONDE = 30e3;                /* apres la fin, l'arene demande des nouvelles des parties qui trainent */
const SONDES_PAR_PASSAGE = 15;
const CONTROLE = 60e3;             /* la base redit chaque minute qui doit sortir du classement (compte supprime, fiche devenue privee, classe) */
const ECRITURE_ESSAIS = 6;         /* premiers essais d'ecriture des resultats dans la base, espaces de 20 s */
const ECRITURE_DELAI = 20e3;
const ECRITURE_LENT = 10 * 60e3;   /* ensuite un essai toutes les 10 minutes, tant que l'arene existe (un jour) */
const FILS_PAR_JOUEUR = 3;         /* onglets ouverts sur l'arene par un meme joueur */
const LOT = 128;                   /* cles ecrites par appel (limite du stockage des objets) */

export const nomArene = id => "arene-" + id;
/* L'interrupteur : le reglage TOURNOIS du Worker. Il se pose comme un secret
   (comme les cles des notifications) : un deploiement ne l'efface pas.
     absent ou "0"     pas de tournoi, pour personne ;
     "1"               ouvert a tous les membres ;
     "Pseudo,Autre"    ouvert a ces seuls pseudos : de quoi essayer un vrai
                       tournoi sur le vrai Cloudflare avant de l'annoncer.
   Les autres membres recoivent alors la meme reponse que s'il etait eteint. */
const reglage = env => String((env && env.TOURNOIS) || "").trim();
export const eteint = env => { const v = reglage(env); return !v || v === "0"; };
export const ouvertA = (env, pseudo) => {
  const v = reglage(env);
  if (v === "1") return true;
  if (!v || v === "0" || typeof pseudo !== "string" || !pseudo) return false;
  return v.toLowerCase().split(",").map(x => x.trim()).includes(pseudo.toLowerCase());
};
const reponse = (code, statut) => new Response(JSON.stringify({ erreur: code }), {
  status: statut, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});

/* ---------- Les deux routes du Worker ---------- */
/* o : les outils d'index.js (sessionLire, memeOrigine, json, erreur, niveau, objet). */
export async function areneRepondre(request, env, url, route, now, o) {
  if (route === "tournoi-classe" || route === "tournoi-classe-fin") return classeRepondre(request, env, url, route, now, o);
  if (request.method !== "GET") return o.erreur("inconnu", 404);

  if (route === "tournoi") {
    /* La carte de l'onglet Jouer. Interrupteur eteint : rien d'autre, et
       aucune lecture de la base. */
    if (eteint(env)) return o.json({ actif: 0, h: now });
    const s = await o.sessionLire(request, env, now);
    if (!s) return o.erreur("session", 401);
    if (!ouvertA(env, s.pseudo)) return o.json({ actif: 0, h: now });
    const { prochain, dernier } = tournoisAutour(now);
    const rep = {
      actif: 1, h: now, max: TOURNOI_MAX, seuils: { vainqueur: VAINQUEUR_MIN, podium: PODIUM_MIN },
      prochain, ferme: (await tournoiFerme(env, s.id)) || null, arene: null,
      /* Rappel des tournois (2026-12-01, rappels.js) : les jours choisis par le
         membre, et la cle des notifications (null tant qu'elles ne sont pas en place). */
      rappel: await rappelLire(env, s.id), cle: await cleSiPret(env, now)
    };
    /* L'arene a regarder : celle du prochain tournoi des que l'on peut y
       entrer ; sinon celle du dernier, tant qu'elle existe (ecran de fin). */
    const t = prochain && now >= prochain.inscription ? prochain : dernier && now < dernier.fin + TOURNOI_ARENE_GARDE ? dernier : null;
    if (t) {
      try {
        const r = await o.objet(nomArene(t.id)).fetch("https://partie/arene-etat?j=" + s.id);
        if (r.ok) rep.arene = await r.json();
      } catch (e) {}
    }
    return o.json(rep);
  }

  /* tournoi-ws : entrer dans l'arene, c'est ouvrir ce fil. Le SERVEUR refuse
     les fiches privees et les eleves d'une Classe, a chaque ouverture. */
  if ((request.headers.get("Upgrade") || "").toLowerCase() !== "websocket") return o.erreur("requete", 426);
  if (!o.memeOrigine(request, true)) return o.erreur("origine", 403);
  if (eteint(env)) return o.erreur("ferme", 404);
  const demande = url.searchParams.get("id") || "";
  if (CLASSE_ID.test(demande)) return classeFil(request, env, url, demande, now, o);
  const t = tournoiParId(demande);
  if (!t) return o.erreur("requete", 400);
  const s = await o.sessionLire(request, env, now);
  if (!s) return o.erreur("session", 401);
  if (!ouvertA(env, s.pseudo)) return o.erreur("ferme", 404);
  if (now < t.inscription) return o.erreur("tot", 403);
  if (now >= t.fin + TOURNOI_ARENE_GARDE) return o.erreur("tournoi", 404);
  const ferme = await tournoiFerme(env, s.id);
  if (ferme) return o.erreur(ferme, ferme === "indisponible" ? 503 : 403);
  const h = new Headers(request.headers);
  h.set("X-Joueur", String(s.id));
  h.set("X-Pseudo", encodeURIComponent(s.pseudo));
  h.set("X-Elo", String(await o.niveau(env, s.id, t.cad)));
  h.set("X-Tournoi", t.id);
  /* Ce que seul le Worker dit a l'arene : un navigateur ne l'ecrit pas a sa place. */
  for (const k of EN_TETES_CLASSE) h.delete(k);
  return o.objet(nomArene(t.id)).fetch(new Request("https://partie/arene-ws", { headers: h }));
}

/* ---------- Le tournoi de classe : ses routes ---------- */
const EN_TETES_CLASSE = ["X-Groupe", "X-Debut", "X-Fin", "X-Cad", "X-Voir"];
/* Entrer dans l'arene d'une classe. Le SERVEUR verifie, a chaque ouverture du
   fil, que le membre est de cette classe (ou son enseignant) ; pour tout
   autre, le tournoi n'existe pas. Base en panne : personne n'entre. */
async function classeFil(request, env, url, id, now, o) {
  const s = await o.sessionLire(request, env, now);
  if (!s) return o.erreur("session", 401);
  if (!ouvertA(env, s.pseudo)) return o.erreur("ferme", 404);
  let t = null, role = "";
  try { t = await tournoiClasseLire(env, id); if (t) role = await tournoiClasseRole(env, t, s.id); } catch (e) { return o.erreur("indisponible", 503); }
  if (!t || !role) return o.erreur("tournoi", 404);
  /* Regarder sans jouer : l'enseignant seulement. */
  const voir = url.searchParams.get("voir") === "1";
  if (voir && role !== "prof") return o.erreur("tournoi", 404);
  /* Le tournoi d'un club est ferme aux eleves d'une Classe : celui qui a cree
     le club peut le regarder, pas y jouer (les membres sont deja refuses par
     leur role). */
  if (!voir && role === "prof") {
    try { if (await tournoiClubFerme(env, t, s.id)) return o.erreur("classe", 403); } catch (e) { return o.erreur("indisponible", 503); }
  }
  if (now < t.inscription) return o.erreur("tot", 403);
  if (now >= t.fin + TOURNOI_ARENE_GARDE) return o.erreur("tournoi", 404);
  const h = new Headers(request.headers);
  h.set("X-Joueur", String(s.id));
  h.set("X-Pseudo", encodeURIComponent(s.pseudo));
  h.set("X-Elo", String(voir ? 800 : await o.niveau(env, s.id, t.cad)));
  h.set("X-Tournoi", t.id);
  h.set("X-Groupe", String(t.groupe));
  h.set("X-Debut", String(t.debut));
  h.set("X-Fin", String(t.fin));
  h.set("X-Cad", String(t.cad));
  h.set("X-Voir", voir ? "1" : "0");
  return o.objet(nomArene(t.id)).fetch(new Request("https://partie/arene-ws", { headers: h }));
}
async function classeRepondre(request, env, url, route, now, o) {
  const m = request.method;
  /* Ouvert ou non (l'ecran de l'enseignant ne propose rien tant que
     l'interrupteur est eteint), et, avec un identifiant, ou en est ce
     tournoi. */
  if (route === "tournoi-classe" && m === "GET") {
    if (eteint(env)) return o.json({ actif: 0, h: now });
    const s = await o.sessionLire(request, env, now);
    if (!s) return o.erreur("session", 401);
    if (!ouvertA(env, s.pseudo)) return o.json({ actif: 0, h: now });
    const rep = { actif: 1, h: now, cadences: CLASSE_CADENCES, durees: CLASSE_DUREES, delai: CLASSE_DELAI, avance: CLASSE_AVANCE, tournoi: null, role: "", arene: null };
    const id = url.searchParams.get("id") || "";
    if (id) {
      let t = null, role = "";
      try { t = await tournoiClasseLire(env, id); if (t) role = await tournoiClasseRole(env, t, s.id); } catch (e) { return o.erreur("indisponible", 503); }
      if (!t || !role) return o.erreur("tournoi", 404);
      rep.tournoi = { id: t.id, debut: t.debut, fin: t.fin, inscription: t.inscription, cad: t.cad, etat: t.etat, sorte: t.sorte, g: t.groupe };
      rep.role = role;
      if (now >= t.inscription && now < t.fin + TOURNOI_ARENE_GARDE) {
        try {
          const a = await o.objet(nomArene(t.id)).fetch("https://partie/arene-etat?j=" + s.id);
          if (a.ok) rep.arene = await a.json();
        } catch (e) {}
      }
    }
    return o.json(rep);
  }
  if (m !== "POST") return o.erreur("inconnu", 404);
  if (!o.memeOrigine(request)) return o.erreur("origine", 403);
  if (eteint(env)) return o.erreur("ferme", 404);
  const s = await o.sessionLire(request, env, now);
  if (!s) return o.erreur("session", 401);
  if (!ouvertA(env, s.pseudo)) return o.erreur("ferme", 404);
  let d = null;
  try { d = JSON.parse((await request.text()).slice(0, 300)); } catch (e) {}
  if (!d || typeof d !== "object") return o.erreur("requete", 400);

  /* Lancer : seul l'enseignant de la classe, et tous les plafonds dans
     l'insertion (tournoiClasseCreer). quand : 0 pour maintenant, sinon
     l'heure du debut. */
  if (route === "tournoi-classe") {
    const quand = d.quand === undefined ? 0 : d.quand;
    if (!Number.isInteger(d.g) || d.g <= 0 || !CLASSE_CADENCES.includes(d.cad) || !CLASSE_DUREES.includes(d.duree) || !Number.isInteger(quand) || quand < 0) return o.erreur("requete", 400);
    if (quand && (quand < now - 60e3 || quand > now + CLASSE_AVANCE)) return o.erreur("requete", 400);
    /* Jamais moins de 3 minutes devant soi : le temps que chacun entre. */
    const debut = Math.ceil(Math.max(quand, now + CLASSE_DELAI) / 1000) * 1000;
    const id = "c" + o.idTirer();
    const refus = await tournoiClasseCreer(env, { id, g: d.g, prof: s.id, debut, cad: d.cad, duree: d.duree }, now);
    if (refus) return o.erreur(refus, refus === "groupe" ? 404 : refus === "indisponible" ? 503 : refus === "trop" ? 429 : 409);
    return o.json({ id, debut, fin: debut + d.duree * 60e3, inscription: debut - TOURNOI_INSCRIPTION, cad: d.cad }, 201);
  }

  /* Annuler (avant le debut : l'annonce disparait, ceux qui attendaient
     sortent) ou terminer (pendant : plus aucune partie ne commence, celles en
     cours vont a leur terme, le classement est garde). */
  let t = null;
  try { t = await tournoiClasseLire(env, d.id); } catch (e) { return o.erreur("indisponible", 503); }
  if (!t || t.prof !== s.id) return o.erreur("tournoi", 404);
  if (t.etat === 2 || now >= t.fin) return o.json({ ok: true, fait: "fini" });
  const arene = o.objet(nomArene(t.id));
  if (now < t.debut) {
    if (!(await tournoiClasseAnnuler(env, t.id))) return o.erreur("indisponible", 503);
    try { await arene.fetch("https://partie/arene-annuler", { method: "POST" }); } catch (e) {}
    return o.json({ ok: true, fait: "annule" });
  }
  let rep = null;
  try { rep = await arene.fetch("https://partie/arene-terminer", { method: "POST" }); } catch (e) {}
  /* Personne n'est entre : il n'y a pas d'arene, l'annonce s'efface. */
  if (rep && rep.status === 404) { await tournoiClasseAnnuler(env, t.id); return o.json({ ok: true, fait: "annule" }); }
  if (!rep || !rep.ok) return o.erreur("indisponible", 503);
  await tournoiClasseRaccourcir(env, t.id, now);
  return o.json({ ok: true, fait: "termine" });
}
/* Les heures d'un tournoi de classe, telles que le Worker les a lues dans
   l'annonce et passees a l'arene. */
function classeDesEnTetes(h, id) {
  const groupe = +h.get("X-Groupe"), debut = +h.get("X-Debut"), fin = +h.get("X-Fin"), cad = +h.get("X-Cad");
  if (!CLASSE_ID.test(id) || !Number.isInteger(groupe) || groupe <= 0 || !(debut > 0) || !(fin >= debut) || !Number.isInteger(cad)) return null;
  return { id, debut, fin, inscription: debut - TOURNOI_INSCRIPTION, cad, groupe };
}

/* ---------- L'arene ---------- */
/* Ce que l'objet garde :
     "ar"        le tournoi : { id, debut, fin, cad, phase, ecrit, essais, finalA, g }
                 g : le numero de la classe (0 pour un tournoi public)
                 phase : "avant" (inscriptions), "jeu", "prolongation" (plus
                 d'appariement, les parties en cours finissent), "fini"
                 (classement arrete) ; ecrit : 0 pas encore, 1 resultats dans
                 la base ; essaiA : pas de nouvel essai d'ecriture avant
     "j:<n>"     un joueur : { id, p pseudo, elo a l'entree, e Elo courant,
                 pts, v, n, d, parties, g partie en cours, gc sa couleur,
                 ga son adversaire, adv dernier adversaire, bl fois avec les
                 Blancs, dc derniere couleur, pause, office (pause d'office),
                 abs premiers coups manques de suite, libre (depuis quand il
                 peut etre apparie), sorti (fiche devenue privee, classe,
                 compte supprime), cpt compteurs des badges a la fin } */
export class Arene {
  constructor(ctx, env, outils) {
    this.ctx = ctx; this.env = env; this.o = outils;
    this.m = undefined;        /* le tournoi, relu apres un sommeil */
    this.j = null;             /* les joueurs : Map numero -> fiche */
    this.sales = new Set();    /* joueurs a reecrire */
    this.metaSale = false;
    this.diff = false;         /* le classement a change et n'est pas encore parti (en memoire seulement) */
    this.diffA = 0;            /* derniere diffusion */
    this.aDire = new Set();    /* joueurs a prevenir tout de suite */
    this.reste = false;        /* il reste des paires a former au prochain reveil */
    this.ctrlA = 0;            /* dernier controle de la minute (controler) ; oublie apres un sommeil : on recontrole au reveil */
    this.file = null;
  }

  /* Un evenement apres l'autre. Une ecriture refusee (limite du jour) : ce
     qui est en memoire n'est plus sur, on relira. */
  serie(f) {
    const p = (this.file || Promise.resolve()).then(async () => {
      try { return await f(); }
      catch (e) { this.m = undefined; this.j = null; this.sales.clear(); this.metaSale = false; this.aDire.clear(); throw e; }
    });
    this.file = p.catch(() => {});
    return p;
  }
  async charger() {
    if (this.m !== undefined) return this.m;
    const m = (await this.ctx.storage.get("ar")) || null, j = new Map();
    if (m) for (const x of (await this.ctx.storage.list({ prefix: "j:" })).values()) j.set(x.id, x);
    this.j = j; this.m = m;
    return m;
  }
  salir(x) { this.sales.add(x.id); }
  async sauver() {
    const l = [];
    if (this.metaSale) l.push(["ar", this.m]);
    for (const id of this.sales) { const x = this.j.get(id); if (x) l.push(["j:" + id, x]); }
    this.metaSale = false; this.sales.clear();
    for (let i = 0; i < l.length; i += LOT) await this.ctx.storage.put(Object.fromEntries(l.slice(i, i + LOT)));
  }
  /* Le reveil n'est repose que s'il doit sonner plus tot que celui qui attend. */
  async reveil(quand, now) {
    if (!Number.isFinite(quand)) return;
    const a = await this.ctx.storage.getAlarm();
    if (a && a > now && a <= quand) return;
    await this.ctx.storage.setAlarm(quand);
  }

  fils(id) {
    const l = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState > 1) continue;
      const a = ws.deserializeAttachment() || {};
      if (a.a && (id === undefined || a.j === id)) l.push(ws);
    }
    return l;
  }
  /* Ceux qui ont la page du tournoi ouverte : eux seuls sont apparies. */
  presents() {
    const s = new Set();
    for (const ws of this.fils()) { const a = ws.deserializeAttachment(); if (!a.s) s.add(a.j); }
    return s;
  }
  enCours() { return Array.from(new Set([...this.j.values()].filter(x => x.g).map(x => x.g))); }
  classement() { return classer([...this.j.values()].filter(x => x.parties > 0 && !x.sorti)); }
  /* Qui doit sortir : la regle des tournois publics (fiche privee, classe),
     ou celle de la classe (il n'en est plus membre). */
  sortis(ids) { return this.m.g ? tournoiClasseSortis(this.env, this.m.g, ids) : tournoiSortis(this.env, ids); }

  /* ----- Ce que voit la page ----- */
  /* La part commune : la meme pour tous.
       id, debut, fin, cad, h (heure du serveur : les comptes a rebours se
       calculent contre elle, pas contre l'horloge de l'appareil), phase,
       nb inscrits, jeu parties en cours, n joueurs classes,
       top : [[rang, pseudo, points, parties, en partie 0|1], ...] (20 au plus),
       arrete : 1 quand le classement ne bougera plus (podium permis),
       garde : 1 quand les resultats sont dans la base (badges permis). */
  vueCommune(now, cl) {
    const m = this.m;
    const v = {
      t: "arene", id: m.id, debut: m.debut, fin: m.fin, cad: m.cad, h: now, phase: m.phase,
      nb: this.j.size, jeu: this.enCours().length, n: cl.length,
      top: cl.slice(0, m.g ? CLASSE_TOP : TOP).map(x => [x.rang, x.p, x.pts, x.parties, x.g ? 1 : 0]),
      arrete: m.phase === "fini" ? 1 : 0, garde: m.ecrit === 1 ? 1 : 0
    };
    /* Tournoi de classe : le classement part en entier (une classe tient en
       cent lignes) et, avant le debut, la liste de ceux qui sont entres :
       l'enseignant voit qui manque. */
    if (m.g) { v.g = 1; if (m.phase === "avant") v.ins = [...this.j.values()].filter(x => !x.sorti).map(x => x.p); }
    return v;
  }
  /* La part de chacun : son rang (null tant qu'il n'a fini aucune partie),
     ses points, sa partie en cours (partie, coul, adv), sa pause, a partir de
     quand il peut etre apparie (libre), son Elo a l'entree et maintenant,
     et, une fois les resultats gardes, cpt : [tournois joues, podiums,
     victoires] pour ses badges. sorti : 1 s'il a quitte le classement (fiche
     devenue privee). */
  vueMoi(x, rangs) {
    return {
      p: x.p, rang: rangs.get(x.id) || null, pts: x.pts, v: x.v, n: x.n, d: x.d, parties: x.parties,
      pause: x.pause, office: x.office, partie: x.g || null, coul: x.g ? x.gc : null, adv: x.g ? x.ga : null,
      libre: !x.g && !x.pause ? x.libre : 0, elo0: x.elo, elo: x.e,
      cpt: this.m.ecrit === 1 && x.cpt ? x.cpt : null, sorti: x.sorti
    };
  }
  /* seulement : les numeros a prevenir, ou null pour tout le monde. */
  envoyer(now, seulement) {
    const fils = this.fils();
    if (!fils.length) return;
    const cl = this.classement(), rangs = new Map(cl.map(x => [x.id, x.rang]));
    const commun = JSON.stringify(this.vueCommune(now, cl)).slice(0, -1);
    for (const ws of fils) {
      const a = ws.deserializeAttachment();
      if (seulement && !seulement.has(a.j)) continue;
      /* Un fil qui regarde (a.s) n'a pas de part a lui. */
      const x = a.s ? null : this.j.get(a.j);
      try { ws.send(commun + ',"moi":' + JSON.stringify(x ? this.vueMoi(x, rangs) : null) + "}"); } catch (e) {}
    }
  }

  /* ----- Apparier ----- */
  /* Fonction pure. libres : joueurs libres ; bloc : [[a, b], ...]. Celui qui
     attend depuis le plus longtemps est servi le premier (s'ils sont en
     nombre impair, ce n'est pas toujours le meme qui reste sur le banc) ; il
     recoit le joueur libre le plus proche en points, puis en Elo. Jamais
     avec un joueur bloque (dans un sens ou dans l'autre) ; jamais deux fois
     de suite le meme adversaire, sauf si les deux attendent depuis 20
     secondes (un tournoi a deux ne s'arrete pas apres une partie).
     Rend [[blancs, noirs], ...]. */
  former(libres, bloc, now) {
    const l = libres.slice().sort((a, b) => a.libre - b.libre || b.pts - a.pts || b.e - a.e || a.id - b.id);
    const interdit = new Set();
    for (const [a, b] of bloc) { interdit.add(a + "|" + b); interdit.add(b + "|" + a); }
    const pris = new Set(), paires = [];
    for (const a of l) {
      if (pris.has(a.id)) continue;
      let b = null;
      for (const x of l) {
        if (x === a || pris.has(x.id) || interdit.has(a.id + "|" + x.id)) continue;
        if ((a.adv === x.id || x.adv === a.id) && !(now - a.libre >= REVANCHE_ATTENTE && now - x.libre >= REVANCHE_ATTENTE)) continue;
        if (!b || Math.abs(x.pts - a.pts) < Math.abs(b.pts - a.pts) || (Math.abs(x.pts - a.pts) === Math.abs(b.pts - a.pts) && Math.abs(x.e - a.e) < Math.abs(b.e - a.e))) b = x;
      }
      if (!b) continue;
      pris.add(a.id); pris.add(b.id);
      /* Les Blancs a celui qui les a eus le moins souvent ; a egalite, a
         celui qui vient de jouer les Noirs ; sinon au hasard. */
      let blancs;
      if (a.bl !== b.bl) blancs = a.bl < b.bl ? a : b;
      else if (a.dc !== b.dc) blancs = a.dc === "n" ? a : b.dc === "n" ? b : a.dc === "b" ? b : a;
      else blancs = crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? a : b;
      paires.push(blancs === a ? [a, b] : [b, a]);
    }
    return paires;
  }
  /* Le controle de la minute (2026-12-03). Avant, la base n'etait interrogee
     que pour les joueurs libres, juste avant de les apparier : celui qui
     supprimait son compte, passait sa fiche en prive ou etait retire de sa
     classe SANS revenir sur la page gardait son pseudo dans le classement en
     direct jusqu'a la fin. Maintenant tous les inscrits pas encore sortis
     sont relus une fois par minute : pendant le jeu et la prolongation un
     reveil le garantit (prochain) ; avant le debut et apres la fin, c'est au
     premier evenement (quelqu'un ouvre la page). Une partie en cours va a son
     terme, et l'adversaire garde ses points. La base ne repond pas : personne
     ne sort, on redemande a la minute suivante. */
  async controler(now) {
    this.ctrlA = now;
    const l = [...this.j.values()].filter(x => !x.sorti);
    if (!l.length) return;
    const sortis = await this.sortis(l.map(x => x.id));
    if (!sortis || !sortis.size) return;
    for (const x of l) if (sortis.has(x.id)) { x.sorti = 1; this.salir(x); this.aDire.add(x.id); this.diff = true; }
  }
  libres(now, presents) {
    return [...this.j.values()].filter(x => !x.g && !x.pause && !x.sorti && x.libre <= now && presents.has(x.id));
  }
  async apparier(now) {
    const m = this.m;
    this.reste = false;
    if (m.phase !== "jeu" || now >= m.fin) return;
    let libres = this.libres(now, this.presents());
    /* Essai a blanc, sans la base : s'il n'y a personne a apparier, on ne la
       derange pas. Les blocages lus au passage precedent servent a cet essai
       tant que ce sont les memes joueurs qui attendent (une minute au plus) :
       deux joueurs bloques, seuls a attendre, ne font pas relire la base
       toutes les 3 secondes. Des qu'une paire semble possible, tout est relu. */
    const cle = l => l.map(x => x.id).sort((a, b) => a - b).join(",");
    const memo = this.blocMemo && this.blocMemo.cle === cle(libres) && now - this.blocMemo.a < 60e3 ? this.blocMemo.bloc : [];
    if (libres.length < 2 || !this.former(libres, memo, now).length) return;
    /* Avant de mettre deux joueurs face a face : la base dit qui doit sortir
       (fiche devenue privee, entree dans une Classe, compte supprime) et qui
       a bloque qui. Si elle ne repond pas, personne n'est apparie. */
    const sortis = await this.sortis(libres.map(x => x.id));
    if (sortis === null) return;
    if (sortis.size) {
      for (const x of libres) if (sortis.has(x.id)) { x.sorti = 1; this.salir(x); this.aDire.add(x.id); this.diff = true; }
      libres = libres.filter(x => !x.sorti);
    }
    const bloc = await tournoiBlocages(this.env, libres.map(x => x.id));
    this.blocMemo = { cle: cle(libres), a: now, bloc };
    const paires = this.former(libres, bloc, now);
    if (paires.length > PAIRES_PAR_PASSAGE) this.reste = true;
    for (const [B, N] of paires.slice(0, PAIRES_PAR_PASSAGE)) {
      const id = this.o.idTirer();
      let cree = false;
      try {
        cree = (await this.env.PARTIES.get(this.env.PARTIES.idFromName(id)).fetch("https://partie/tournoi-creer", {
          method: "POST", body: JSON.stringify({ id, cad: m.cad, ar: m.id, b: { id: B.id, p: B.p }, n: { id: N.id, p: N.p } })
        })).ok;
      } catch (e) {}
      if (!cree) continue;
      B.g = N.g = id; B.gc = "b"; N.gc = "n"; B.ga = N.p; N.ga = B.p;
      B.adv = N.id; N.adv = B.id; B.bl++; B.dc = "b"; N.dc = "n";
      for (const x of [B, N]) { this.salir(x); this.aDire.add(x.id); }
      this.diff = true;
    }
  }

  /* ----- Le resultat d'une partie ----- */
  /* d : { partie, r, m, coups, b, n, elo }. Compte une seule fois : la partie n'est
     reconnue que tant que ses deux joueurs la portent. Rend vrai si elle
     vient d'etre comptee. */
  resultat(d, now) {
    const B = this.j.get(d.b), N = this.j.get(d.n);
    if (!B || !N || !d.partie || B.g !== d.partie || N.g !== d.partie) return false;
    for (const x of [B, N]) { x.g = null; x.gc = null; x.ga = null; x.libre = now + REPOS; this.salir(x); this.aDire.add(x.id); }
    this.diff = true;
    if (d.r !== "1-0" && d.r !== "0-1" && d.r !== "1/2") return true;   /* annulee : personne ne marque */
    if (d.r === "1/2") {
      for (const x of [B, N]) { x.pts += POINTS.n; x.n++; x.parties++; x.abs = 0; }
    } else {
      const g = d.r === "1-0" ? B : N, p = g === B ? N : B;
      g.pts += POINTS.v; g.v++; g.parties++;
      p.pts += POINTS.d; p.d++; p.parties++;
      /* Premier coup non joue : deux fois de suite, pause d'office. Le
         gagnant, lui, n'a peut-etre rien joue non plus (il avait les Noirs et
         attendait) : son compte d'absences ne repart a zero que s'il a joue.
         Sans cela, deux joueurs partis en laissant la page ouverte se
         donneraient des points l'un a l'autre jusqu'a la fin. */
      if (d.m === "absence") {
        p.abs = (p.abs || 0) + 1;
        if (p.abs >= ABSENCES_PAUSE) { p.pause = 1; p.office = 1; }
        if (d.coups >= 1) g.abs = 0;
      } else { g.abs = 0; p.abs = 0; }
    }
    if (d.elo) {
      if (Number.isFinite(d.elo.b)) B.e = d.elo.b;
      if (Number.isFinite(d.elo.n)) N.e = d.elo.n;
    }
    return true;
  }
  /* Apres la fin : des nouvelles des parties qui trainent (ceinture et
     bretelles : chaque partie previent elle-meme l'arene a sa fin). */
  async sonder(now) {
    this.sondeA = now;
    for (const id of this.enCours().slice(0, SONDES_PAR_PASSAGE)) {
      let r = null;
      try { r = await this.env.PARTIES.get(this.env.PARTIES.idFromName(id)).fetch("https://partie/tournoi-partie"); } catch (e) { continue; }
      if (r.status === 404) {
        /* La partie n'existe plus : ses joueurs sont liberes, sans point. */
        for (const x of this.j.values()) if (x.g === id) { x.g = null; x.gc = null; x.ga = null; this.salir(x); }
        continue;
      }
      if (!r.ok) continue;
      const d = await r.json();
      if (d && d.fin) this.resultat(d, now);
    }
  }

  /* ----- La fin ----- */
  /* Le classement est arrete. Une partie qui traine encore ne compte plus
     pour le tournoi (elle compte toujours pour l'Elo). */
  arreter(now) {
    const m = this.m;
    for (const x of this.j.values()) if (x.g) { x.g = null; x.gc = null; x.ga = null; this.salir(x); }
    m.phase = "fini"; m.finalA = now; m.ecrit = 0; m.essais = 0; m.essaiA = 0;
    this.metaSale = true; this.diff = true;
  }
  /* Les resultats vont dans la base, une seule fois (tournoiEcrire porte sa
     propre garde). Une fiche devenue privee pendant le tournoi sort du
     classement avant l'ecriture. Puis les compteurs des badges sont relus,
     pour l'ecran de fin de chacun.
     La base refuse (panne, limite du jour atteinte) : six essais rapproches,
     puis un toutes les dix minutes tant que l'arene existe. Jusqu'au
     2026-12-03 elle abandonnait apres deux minutes : le classement d'un
     tournoi joue jusqu'au bout n'etait alors jamais garde, meme la base
     revenue (et la limite du jour de Cloudflare ne se leve qu'a minuit en
     temps universel). La date du prochain essai est gardee avec le tournoi :
     un sommeil de l'objet ne la fait pas oublier. */
  async garder(now) {
    const m = this.m;
    m.essaiA = now + ECRITURE_DELAI;
    this.metaSale = true;
    const rate = () => { m.essais = (m.essais || 0) + 1; if (m.essais >= ECRITURE_ESSAIS) m.essaiA = now + ECRITURE_LENT; };
    let cl = this.classement();
    /* Personne n'a joue : rien n'est garde, et l'annonce d'un tournoi de classe s'efface. */
    const vide = async () => { if (m.g) await tournoiClasseAnnuler(this.env, m.id); m.ecrit = 1; this.diff = true; };
    if (!cl.length) return vide();
    const sortis = await this.sortis(cl.map(x => x.id));
    if (sortis === null) return rate();
    if (sortis.size) {
      for (const x of this.j.values()) if (sortis.has(x.id) && !x.sorti) { x.sorti = 1; this.salir(x); }
      cl = this.classement();
      this.diff = true;
      if (!cl.length) return vide();
    }
    if (!(await tournoiEcrire(this.env, { id: m.id, debut: m.debut, cad: m.cad, groupe: m.g || 0 }, cl))) return rate();
    const cpt = await tournoiCompteurs(this.env, cl.map(x => x.id));
    for (const c of cl) { const x = this.j.get(c.id); x.cpt = cpt[c.id] || null; this.salir(x); }
    m.ecrit = 1; this.diff = true;
  }
  async effacer(raison) {
    for (const ws of this.fils()) { try { ws.close(1000, raison || "fin"); } catch (e) {} }
    await this.ctx.storage.deleteAll();
    this.m = null; this.j = new Map(); this.sales.clear(); this.metaSale = false; this.aDire.clear(); this.diff = false;
  }

  /* ----- Le tour de garde : tout ce qui est du, a chaque evenement ----- */
  prochain(now) {
    const m = this.m;
    let t = Infinity;
    if (m.phase === "avant") t = m.debut;
    else if (m.phase === "jeu") {
      t = m.fin;
      if (this.reste) t = Math.min(t, now + 300);
      else {
        /* Deux joueurs libres ou presque : on y revient des que le second l'est. */
        const presents = this.presents();
        const l = [...this.j.values()].filter(x => !x.g && !x.pause && !x.sorti && presents.has(x.id)).map(x => x.libre).sort((a, b) => a - b);
        if (l.length >= 2) t = Math.min(t, l[1] > now ? l[1] : now + TIC);
      }
    } else if (m.phase === "prolongation") t = Math.min(m.fin + TOURNOI_PROLONGATION, now + SONDE);
    else {
      t = m.finalA + TOURNOI_ARENE_GARDE;
      if (m.ecrit === 0) t = Math.min(t, Math.max(now + 1000, m.essaiA || 0));
    }
    /* Le controle de la minute, tant qu'un classement se joue. */
    if ((m.phase === "jeu" || m.phase === "prolongation") && [...this.j.values()].some(x => !x.sorti)) t = Math.min(t, Math.max(now + 1000, (this.ctrlA || 0) + CONTROLE));
    if (this.diff) t = Math.min(t, Math.max(now + 200, this.diffA + DIFFUSION));
    return t;
  }
  async tourner(now) {
    const m = this.m;
    if (!m) return;
    if (m.phase === "avant" && now >= m.debut) { m.phase = "jeu"; this.metaSale = true; this.diff = true; }
    if (m.phase === "jeu" && now >= m.fin) { m.phase = "prolongation"; this.metaSale = true; this.diff = true; this.sondeA = now; }
    if (now - (this.ctrlA || 0) >= CONTROLE) await this.controler(now);
    if (m.phase === "jeu") await this.apparier(now);
    if (m.phase === "prolongation") {
      const tard = now >= m.fin + TOURNOI_PROLONGATION;
      if (!tard && this.enCours().length && now - (this.sondeA || 0) >= SONDE) await this.sonder(now);
      if (tard || !this.enCours().length) this.arreter(now);
    }
    if (m.phase === "fini") {
      if (now >= m.finalA + TOURNOI_ARENE_GARDE) return this.effacer();
      if (m.ecrit === 0 && now >= (m.essaiA || 0)) await this.garder(now);
    }
    /* Le classement : tout de suite s'il n'est pas parti depuis 2 secondes ;
       sinon seulement a ceux qu'il faut prevenir sans attendre (apparies,
       partie finie), et le reste au prochain reveil. */
    if (this.diff && now - this.diffA >= DIFFUSION) {
      this.envoyer(now, null);
      this.diff = false; this.diffA = now; this.aDire.clear();
    } else {
      if (this.aDire.size) { this.envoyer(now, this.aDire); this.aDire.clear(); }
    }
    await this.reveil(this.prochain(now), now);
    await this.sauver();
  }

  /* ----- Les entrees ----- */
  async fetch(request, url, now) {
    if (url.pathname === "/arene-ws") return this.serie(() => this.fil(request, now));
    if (url.pathname === "/arene-resultat") {
      const d = await request.json();
      return this.serie(async () => {
        if (await this.charger()) { this.resultat(d, now); await this.tourner(now); }
        /* Toujours « recu » : comptee, deja comptee, ou arene disparue, la partie n'a plus a rappeler. */
        return new Response(null, { status: 204 });
      });
    }
    /* Tournoi de classe : l'enseignant termine avant l'heure. Plus aucune
       partie ne commence ; celles en cours vont a leur terme et comptent. */
    if (url.pathname === "/arene-terminer") {
      return this.serie(async () => {
        const m = await this.charger();
        if (!m || !m.g) return new Response(null, { status: 404 });
        if ((m.phase === "avant" || m.phase === "jeu") && now < m.fin) {
          m.fin = now; if (m.debut > now) m.debut = now;
          this.metaSale = true; this.diff = true;
        }
        await this.tourner(now);
        return new Response(null, { status: 204 });
      });
    }
    /* Tournoi de classe : l'enseignant annule avant le debut. Ceux qui
       attendaient sortent (raison « annule ») et l'arene s'efface. */
    if (url.pathname === "/arene-annuler") {
      return this.serie(async () => {
        const m = await this.charger();
        if (m && m.g && m.phase === "avant") await this.effacer("annule");
        return new Response(null, { status: 204 });
      });
    }
    if (url.pathname === "/arene-etat") {
      const j = +url.searchParams.get("j");
      return this.serie(async () => {
        if (!(await this.charger())) return new Response("null", { headers: { "Content-Type": "application/json" } });
        await this.tourner(now);
        const m = this.m;
        if (!m) return new Response("null", { headers: { "Content-Type": "application/json" } });
        const x = this.j.get(j);
        return new Response(JSON.stringify({
          id: m.id, phase: m.phase, nb: this.j.size, jeu: this.enCours().length,
          inscrit: x ? 1 : 0, parties: x ? x.parties : 0, arrete: m.phase === "fini" ? 1 : 0
        }), { headers: { "Content-Type": "application/json" } });
      });
    }
    return new Response(null, { status: 404 });
  }
  /* Entrer dans l'arene (ou y revenir). Le Worker a deja verifie la session
     et le droit d'entrer ; ici le calendrier, le plafond, et l'inscription. */
  async fil(request, now) {
    const tid = request.headers.get("X-Tournoi") || "";
    /* Un tournoi de classe : ses heures viennent de l'annonce, lue par le Worker. */
    const t = CLASSE_ID.test(tid) ? classeDesEnTetes(request.headers, tid) : tournoiParId(tid);
    const voir = !!(t && t.groupe) && request.headers.get("X-Voir") === "1";
    const id = +request.headers.get("X-Joueur"), pseudo = decodeURIComponent(request.headers.get("X-Pseudo") || ""), elo = +request.headers.get("X-Elo") || 800;
    if (!t || !Number.isInteger(id) || id <= 0) return reponse("requete", 400);
    await this.charger();
    if (!this.m) {
      if (now < t.inscription) return reponse("tot", 403);
      if (now >= t.fin) return reponse("fini", 403);
      this.m = { id: t.id, debut: t.debut, fin: t.fin, cad: t.cad, phase: "avant", ecrit: 0, essais: 0, finalA: 0, g: t.groupe || 0 };
      this.metaSale = true;
    }
    let x = this.j.get(id);
    /* L'enseignant regarde : ni inscrit, ni apparie, ni classe. */
    if (voir) x = null;
    else if (!x) {
      /* Apres la 30e minute, on ne s'inscrit plus ; les inscrits, eux, reviennent voir la fin. */
      if (now >= this.m.fin || this.m.phase === "prolongation" || this.m.phase === "fini") return reponse("fini", 403);
      if (this.j.size >= TOURNOI_MAX) return reponse("complet", 403);
      x = { id, p: pseudo, elo, e: elo, pts: 0, v: 0, n: 0, d: 0, parties: 0, g: null, gc: null, ga: null, adv: 0, bl: 0, dc: "", pause: 0, office: 0, abs: 0, libre: now, sorti: 0, cpt: null };
      this.j.set(id, x); this.salir(x); this.diff = true;
    } else {
      if (x.p !== pseudo) { x.p = pseudo; this.salir(x); }
      /* Il etait sorti (fiche privee) et le Worker le laisse rentrer : sa fiche est redevenue publique. */
      if (x.sorti && this.m.phase !== "fini") { x.sorti = 0; this.salir(x); this.diff = true; }
    }
    const miens = this.fils(id).sort((a, b) => (a.deserializeAttachment().t || 0) - (b.deserializeAttachment().t || 0));
    while (miens.length >= FILS_PAR_JOUEUR) { try { miens.shift().close(1000, "onglets"); } catch (e) {} }
    const paire = new WebSocketPair();
    this.ctx.acceptWebSocket(paire[1]);
    paire[1].serializeAttachment(voir ? { a: 1, j: id, t: now, g: 0, s: 1 } : { a: 1, j: id, t: now, g: 0 });
    this.aDire.add(id);
    await this.tourner(now);
    return new Response(null, { status: 101, webSocket: paire[0] });
  }
  async message(ws, texte, att) {
    const now = Date.now();
    if (typeof texte !== "string" || texte.length > 100) return;
    let d;
    try { d = JSON.parse(texte); } catch (e) { return; }
    if (!d || !["pause", "reprise", "sortir"].includes(d.t) || att.s) return;
    if (now - (att.g || 0) < GESTE) return;
    att.g = now;
    ws.serializeAttachment(att);
    try {
      await this.serie(async () => {
        const m = await this.charger(), x = m && this.j.get(att.j);
        if (!x || m.phase === "fini") return;
        if (d.t === "sortir" && !x.g && x.parties === 0) {
          /* Il n'a rien joue : son inscription disparait. */
          this.j.delete(x.id); this.sales.delete(x.id);
          await this.ctx.storage.delete("j:" + x.id);
          for (const f of this.fils(x.id)) { try { f.close(1000, "sorti"); } catch (e) {} }
          this.diff = true;
        } else {
          if (d.t === "reprise") { x.pause = 0; x.office = 0; x.abs = 0; x.libre = Math.max(x.libre, now); }
          else { x.pause = 1; x.office = 0; }
          this.salir(x); this.aDire.add(x.id);
        }
        await this.tourner(now);
      });
    } catch (e) {
      try { ws.send(JSON.stringify({ t: "erreur", e: "limite" })); } catch (x) {}
    }
  }
  /* Un fil se ferme : rien a ecrire. Le joueur n'est simplement plus apparie
     tant qu'il n'a pas rouvert la page ; sa partie en cours continue, pendule
     comprise. */
  fermeture(ws, code) {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, ""); } catch (e) {}
  }
  alarme(now) {
    return this.serie(async () => {
      /* Reveille apres un sommeil : on ne sait plus si un classement
         attendait de partir. Il part (c'est gratuit), plutot que de garder
         ce detail dans le stockage a chaque changement. */
      const dormait = this.m === undefined;
      if (!(await this.charger())) return;
      if (dormait && this.m.phase !== "avant") this.diff = true;
      await this.tourner(now);
    });
  }
}

/* Pour les tests seulement. */
export const _essai = { REPOS, TIC, REVANCHE_ATTENTE, DIFFUSION, PAIRES_PAR_PASSAGE, ABSENCES_PAUSE, GESTE, TOP, SONDE, ECRITURE_ESSAIS, ECRITURE_DELAI, ECRITURE_LENT, FILS_PAR_JOUEUR, CONTROLE };
