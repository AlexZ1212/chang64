/* chang64 - rappel des tournois du week-end (2026-12-01, phase 4)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Un membre peut demander a etre prevenu, le samedi, le dimanche ou les deux,
 * quand l'entree du tournoi ouvre (16 h 50 a Paris, dix minutes avant le
 * debut). Choix d'Alexandre (QCM du 01/12) : reglages separes de ceux de la
 * correspondance (colonne abonnements.corr), silence de 22 h a 8 h a l'heure
 * de l'appareil respecte, deux interrupteurs, ferme aux fiches privees et aux
 * eleves d'une Classe, rien tant que l'interrupteur TOURNOIS est eteint.
 *
 * L'heure : deux declencheurs (wrangler.toml), 14 h 50 et 15 h 50 UTC le
 * samedi et le dimanche. A chaque passage, le Worker regarde si l'entree du
 * prochain tournoi ouvre maintenant (calendrier de regles.js, a l'heure de
 * Paris) : l'un des deux passages ne fait rien, l'heure d'ete et l'heure
 * d'hiver se reglent seules.
 *
 * L'envoi : un passage du Worker n'a droit qu'a 50 requetes sortantes (offre
 * gratuite). Le declencheur reveille donc un objet « rappels-<id> » (meme
 * classe que les parties, sans migration), qui envoie par lots de 30 en se
 * reveillant lui-meme toutes les 2 secondes. Il ne garde que la derniere
 * adresse servie : rien de personnel n'est copie dans l'objet.
 *
 * Les textes et l'envoi lui-meme sont dans notifs.js (rappelsLot,
 * rappelEnvoyer). */
import { tournoisAutour } from "../functions/api/tournoi/regles.js";
import { ouvertA, eteint } from "./arene.js";
import { rappelsLot, rappelEnvoyer, RAPPELS_PAR_LOT, RAPPEL_SAMEDI, RAPPEL_DIMANCHE } from "./notifs.js";

const MIN = 60e3;
export const RAPPEL_AVANCE = 5 * MIN;     /* un passage un peu en avance compte encore */
export const RAPPEL_PAUSE = 2000;         /* entre deux lots */
export const RAPPEL_DUREE = 15 * MIN;     /* passe ce delai, l'envoi s'arrete la ou il en est */
export const CRONS_RAPPEL = ["50 14 * * sat,sun", "50 15 * * sat,sun"];
export const nomRappels = id => "rappels-" + id;

/* Le tournoi dont l'entree ouvre maintenant, ou null. Fonction pure. */
export function tournoiARappeler(now) {
  const { prochain } = tournoisAutour(now);
  if (!prochain || now < prochain.inscription - RAPPEL_AVANCE || now >= prochain.debut) return null;
  const dimanche = new Date(prochain.id.slice(0, 10) + "T12:00:00Z").getUTCDay() === 0;
  return { id: prochain.id, fin: prochain.fin, dimanche };
}

/* Le passage du declencheur (index.js, scheduled). Ne leve jamais d'erreur. */
export async function rappelsLancer(env, now) {
  try {
    if (eteint(env) || !env.PARTIES) return false;
    const t = tournoiARappeler(now);
    if (!t) return false;
    const r = await env.PARTIES.get(env.PARTIES.idFromName(nomRappels(t.id))).fetch("https://partie/rappels-lancer?id=" + encodeURIComponent(t.id));
    return r.status === 204;
  } catch (e) { return false; }
}

/* ---------- Dans l'objet « rappels-<id> » (index.js, classe Partie) ---------- */
/* ctx : celui de l'objet. Un seul envoi par tournoi : un second passage (ou
   une seconde demande) ne recommence pas. */
export async function rappelsDebut(ctx, env, now, id) {
  const t = tournoiARappeler(now);
  if (!t || t.id !== id) return new Response(null, { status: 409 });
  if (await ctx.storage.get("rp")) return new Response(null, { status: 204 });
  await ctx.storage.put("rp", { id: t.id, fin: t.fin, dimanche: t.dimanche, apres: "", jusqua: now + RAPPEL_DUREE, n: 0 });
  await ctx.storage.setAlarm(now);
  return new Response(null, { status: 204 });
}
export async function rappelsEnCours(ctx) { return !!(await ctx.storage.get("rp")); }
/* Un lot. Le dernier efface tout sauf la marque « fait » (un nouveau passage
   le meme jour ne renvoie rien) ; l'objet s'efface lui-meme le lendemain. */
export async function rappelsAlarme(ctx, env, now) {
  const rp = await ctx.storage.get("rp");
  if (!rp) return;
  if (rp.fini) { if (now > rp.fin + 24 * 60 * MIN) await ctx.storage.deleteAll(); else await ctx.storage.setAlarm(rp.fin + 24 * 60 * MIN + MIN); return; }
  let lot = [];
  if (now < rp.jusqua && !eteint(env)) {
    try { lot = await rappelsLot(env, rp.dimanche ? RAPPEL_DIMANCHE : RAPPEL_SAMEDI, rp.apres); } catch (e) { lot = []; }
  }
  for (const a of lot) {
    /* Interrupteur reserve a quelques pseudos (essais) : eux seuls. */
    if (ouvertA(env, a.pseudo)) rp.n += await rappelEnvoyer(env, a, rp, now);
  }
  if (lot.length) rp.apres = lot[lot.length - 1].endpoint;
  if (lot.length < RAPPELS_PAR_LOT) {
    try { console.log("rappel tournoi", rp.id, "envoyes", rp.n); } catch (x) {}
    rp.fini = 1; rp.apres = "";
    await ctx.storage.put("rp", rp);
    await ctx.storage.setAlarm(rp.fin + 24 * 60 * MIN + MIN);
    return;
  }
  await ctx.storage.put("rp", rp);
  await ctx.storage.setAlarm(now + RAPPEL_PAUSE);
}
