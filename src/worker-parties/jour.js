/* chang64 - rappel de l'exercice du jour (2026-12-06, chantier 12)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un membre peut demander, appareil par appareil, un rappel le soir quand son
 * exercice du jour n'est pas fait. Choix d'Alexandre (QCM du 06/12) : un seul
 * avis, a 19 h a l'heure de l'appareil, seulement si l'exercice n'est pas
 * fait ; le texte parle de la serie quand il y en a une ; membres seulement.
 *
 * L'heure : aucun declencheur de plus. Le passage de chaque heure (index.js,
 * scheduled, a la minute 17) regarde chez quels appareils il est 19 h
 * (colonne abonnements.fuseau, redite par la page a chaque visite). Un
 * appareil tombe dans un seul passage par jour, meme avec un decalage a la
 * demi-heure ou au quart d'heure.
 *
 * « Pas fait » : la page d'un membre envoie sa progression au compte une
 * vingtaine de secondes apres l'exercice (comptes.donnees). On y lit le
 * dernier jour ou l'exercice du jour a ete reussi (progress.lastDay) et la
 * longueur de la serie (progress.days). Rien d'autre n'est lu, rien n'est
 * ecrit : pas de trace de ce qui a ete envoye.
 *
 * L'envoi : comme le rappel des tournois (rappels.js), un passage du Worker
 * n'a droit qu'a 50 requetes sortantes. Le passage reveille donc un objet
 * « jour-<heure> » (meme classe que les parties, sans migration) qui envoie
 * par lots de 30 toutes les 2 secondes. Il ne garde que la derniere adresse
 * servie, puis s'efface deux heures plus tard. Si personne n'est a prevenir
 * a cette heure, aucun objet n'est reveille.
 *
 * Sans la colonne abonnements.jour (ajoutee a la main), rien ne part et rien
 * n'echoue (jourPresent, notifs.js). */
import { envoyer, pret, jourPresent, LANGUES } from "./notifs.js";

const MIN = 60e3, H = 3600e3;
export const JOUR_HEURE = 19;             /* a l'heure de l'appareil */
export const JOUR_PAR_LOT = 30;           /* requetes sortantes permises par reveil */
export const JOUR_PAUSE = 2000;           /* entre deux lots */
export const JOUR_DUREE = 15 * MIN;       /* passe ce delai, l'envoi s'arrete la ou il en est */
export const JOUR_GARDE = 2 * H;          /* la marque « fait » : plus longtemps que l'heure servie */
export const nomJour = cle => "jour-" + cle;
/* L'heure servie, en temps universel : « 2026120618 ». */
export function jourCle(now) { return new Date(now).toISOString().slice(0, 13).replace(/[^0-9]/g, ""); }

/* ---------- Textes ---------- */
/* Le titre, l'avis sans serie, l'avis avec une serie de {n} jours (n >= 2). */
const TEXTES = {
  en: ["Puzzle of the day", "Your puzzle of the day is waiting for you.", "Your {n}-day streak continues if you solve it before midnight."],
  fr: ["Exercice du jour", "Ton exercice du jour t'attend.", "Ta série de {n} jours continue si tu le fais avant minuit."],
  es: ["Ejercicio del día", "Tu ejercicio del día te espera.", "Tu racha de {n} días sigue si lo resuelves antes de medianoche."],
  pt: ["Exercício do dia", "Seu exercício do dia está esperando por você.", "Sua sequência de {n} dias continua se você resolver antes da meia-noite."],
  de: ["Aufgabe des Tages", "Deine Aufgabe des Tages wartet auf dich.", "Deine Serie von {n} Tagen geht weiter, wenn du sie vor Mitternacht löst."],
  ru: ["Задача дня", "Задача дня ждёт тебя.", "Твоя серия из {n} {j} продолжится, если решишь задачу до полуночи."],
  it: ["Esercizio del giorno", "Il tuo esercizio del giorno ti aspetta.", "La tua serie di {n} giorni continua se lo risolvi prima di mezzanotte."],
  tr: ["Günün bulmacası", "Günün bulmacası seni bekliyor.", "{n} günlük serin, bulmacayı gece yarısından önce çözersen devam eder."],
  pl: ["Zadanie dnia", "Zadanie dnia czeka na ciebie.", "Twoja seria {n} dni trwa dalej, jeśli rozwiążesz zadanie przed północą."],
  id: ["Teka-teki hari ini", "Teka-teki hari ini menunggumu.", "Rangkaian {n} harimu berlanjut jika kamu menyelesaikannya sebelum tengah malam."]
};
/* Russe, apres « из » : 21 дня, 22 дней (le mot s'accorde avec le nombre). */
function joursRu(n) { return n % 10 === 1 && n % 100 !== 11 ? "дня" : "дней"; }
/* Le titre et le corps. serie : la longueur de la serie en cours, ou 0. */
export function jourComposer(langue, serie) {
  const T = TEXTES[langue] || TEXTES.en;
  if (!(serie >= 2)) return { t: T[0], c: T[1] };
  return { t: T[0], c: T[2].replace("{n}", String(serie)).replace("{j}", joursRu(serie)) };
}

/* ---------- Qui prevenir ---------- */
const dateDe = t => new Date(t).toISOString().slice(0, 10);
/* Pour un appareil : faut-il prevenir, et avec quelle serie ? Fonction pure.
   x : { fuseau, dernier, jours } (dernier : « 2026-12-05 », le dernier jour
   reussi ; jours : la longueur de la serie qui finit ce jour-la).
   Rend null (deja fait aujourd'hui) ou { serie } : la serie tient encore
   quand le dernier jour reussi est hier ; sinon on n'en parle pas. */
export function jourAPrevenir(x, now) {
  const ici = now + (x.fuseau | 0) * MIN, auj = dateDe(ici), hier = dateDe(ici - 24 * H);
  const dernier = typeof x.dernier === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.dernier) ? x.dernier : "";
  if (dernier >= auj) return null;
  const n = Number.isInteger(x.jours) && x.jours >= 2 && x.jours <= 5000 ? x.jours : 0;
  return { serie: dernier === hier ? n : 0 };
}
/* Le lot suivant : appareils qui veulent le rappel, session encore ouverte,
   chez qui il est 19 h. Tri par adresse : la suite repart de la derniere
   adresse servie. Une progression illisible vaut « rien de fait ». */
export async function jourLot(env, now, apres, combien) {
  return (await env.DB.prepare(
    "SELECT a.endpoint, a.p256dh, a.auth, a.langue, a.fuseau, " +
    "CASE WHEN json_valid(c.donnees) THEN json_extract(c.donnees, '$.progress.lastDay') END AS dernier, " +
    "CASE WHEN json_valid(c.donnees) THEN json_extract(c.donnees, '$.progress.days') END AS jours " +
    "FROM abonnements a JOIN jetons j ON j.hash = a.jeton AND j.compte_id = a.compte_id JOIN comptes c ON c.id = a.compte_id " +
    /* Les nombres arrivent a la base comme des nombres a virgule : on les
       ramene a des entiers, pour que la division rende l'heure entiere. */
    "WHERE a.jour = 1 AND a.endpoint > ?1 AND ((CAST(?2 AS INTEGER) + a.fuseau) % 1440 + 1440) % 1440 / 60 = CAST(?3 AS INTEGER) " +
    "ORDER BY a.endpoint LIMIT ?4"
  ).bind(apres || "", Math.floor(now / MIN) % 1440, JOUR_HEURE, combien || JOUR_PAR_LOT).all()).results || [];
}
/* Un rappel, sur un appareil. Urgence high (sinon un iPhone verrouille le
   garde pour plus tard) ; il ne sert plus a rien passe minuit chez lui.
   Rend 1 si parti. */
export async function jourEnvoyer(env, a, serie, now) {
  if (!pret(env)) return 0;
  const texte = jourComposer(a.langue, serie);
  const minute = (((Math.floor(now / MIN) + (a.fuseau | 0)) % 1440) + 1440) % 1440;
  const etat = await envoyer(env, a, { t: texte.t, c: texte.c, id: "", g: "jour", l: LANGUES.includes(a.langue) ? a.langue : "en" }, {
    now, sujet: "j" + jourCle(now).slice(0, 8), ttl: Math.max(60, (1440 - minute) * 60), urgence: "high"
  });
  if (etat === "parti") { try { await env.DB.prepare("DELETE FROM abonnements WHERE endpoint = ?1").bind(a.endpoint).run(); } catch (e) {} }
  return etat === "ok" ? 1 : 0;
}

/* ---------- Le passage de chaque heure (index.js, scheduled) ---------- */
/* Ne leve jamais d'erreur. Une lecture de la base ; l'objet n'est reveille
   que s'il y a quelqu'un chez qui il est 19 h. */
export async function jourLancer(env, now) {
  try {
    if (!env || !env.DB || !env.PARTIES || !pret(env) || !(await jourPresent(env, now))) return false;
    if (!(await jourLot(env, now, "", 1)).length) return false;
    const cle = jourCle(now);
    const r = await env.PARTIES.get(env.PARTIES.idFromName(nomJour(cle))).fetch("https://partie/jour-lancer?h=" + cle);
    return r.status === 204;
  } catch (e) { return false; }
}

/* ---------- Dans l'objet « jour-<heure> » (index.js, classe Partie) ---------- */
/* Un seul envoi par heure : un second passage ne recommence pas. */
export async function jourDebut(ctx, env, now, cle) {
  if (cle !== jourCle(now)) return new Response(null, { status: 409 });
  if (await ctx.storage.get("rj")) return new Response(null, { status: 204 });
  await ctx.storage.put("rj", { cle, t: now, apres: "", jusqua: now + JOUR_DUREE, n: 0 });
  await ctx.storage.setAlarm(now);
  return new Response(null, { status: 204 });
}
export async function jourEnCours(ctx) { return !!(await ctx.storage.get("rj")); }
/* Un lot. Tous les lots comptent a partir de l'heure du passage (rj.t) : la
   liste ne bouge pas en cours d'envoi. Le dernier lot garde la marque
   « fait » deux heures, puis l'objet s'efface. */
export async function jourAlarme(ctx, env, now) {
  const rj = await ctx.storage.get("rj");
  if (!rj) return;
  if (rj.fini) { await ctx.storage.deleteAll(); return; }
  let lot = [];
  if (now < rj.jusqua) {
    try { lot = await jourLot(env, rj.t, rj.apres); } catch (e) { lot = []; }
  }
  for (const a of lot) {
    const p = jourAPrevenir(a, rj.t);
    if (p) rj.n += await jourEnvoyer(env, a, p.serie, now);
  }
  if (lot.length) rj.apres = lot[lot.length - 1].endpoint;
  if (lot.length < JOUR_PAR_LOT) {
    try { console.log("rappel jour", rj.cle, "envoyes", rj.n); } catch (x) {}
    rj.fini = 1; rj.apres = "";
    await ctx.storage.put("rj", rj);
    await ctx.storage.setAlarm(rj.t + JOUR_GARDE);
    return;
  }
  await ctx.storage.put("rj", rj);
  await ctx.storage.setAlarm(now + JOUR_PAUSE);
}

export const _essai = { TEXTES, joursRu };
