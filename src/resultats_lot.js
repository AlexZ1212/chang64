/* chang64 - les resultats d'exercices envoyes en un seul lot (2026-11-29,
 * lot 5A du plan « capacite a grandir », design/capacite/etat-des-lieux.md)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * AVANT. Chaque exercice termine envoyait aussitot {id, ok} a /api/resultat
 * (noterPremierEssai, ui2.js) : 15 exercices, 15 requetes. Avec 10 000
 * visiteurs dans la journee (un passage sur Hacker News), le quota gratuit
 * de 100 000 requetes tombait avant le soir.
 *
 * MAINTENANT. noterPremierEssai garde ses regles (une fois par exercice et
 * par chargement, rien pendant le Sprint ni pour une erreur rejouee) et
 * confie le resultat a resultatNoter. Les resultats s'accumulent et partent
 * ensemble, en une requete, quand la page passe a l'arriere-plan ou se
 * ferme (visibilitychange, pagehide), par sendBeacon, ou fetch keepalive a
 * defaut. Le contenu ne change pas : le numero de l'exercice et reussi ou non,
 * rien d'autre, plus un numero de lot tire au hasard, qui ne sert qu'a ne pas
 * compter deux fois le meme lot (functions/api/resultat.js).
 *
 * Trois garde-fous :
 * - TAILLE. Un lot porte au plus RL_MAX resultats ; a RL_MAX, il part tout de
 *   suite, sans attendre la sortie. Le serveur refuse au-dela.
 * - AUCUNE PERTE. La liste en attente est gardee dans le stockage du
 *   navigateur, sous une cle propre a cet onglet. Si la page est tuee avant
 *   d'avoir pu envoyer (telephone a court de memoire, plantage), la visite
 *   suivante trouve la cle orpheline, la reprend et l'envoie.
 * - AUCUN DOUBLE COMPTAGE. Le stockage fait foi : on lit la cle avant
 *   d'ajouter ou d'envoyer. Un autre onglet qui l'a reprise l'a effacee ; ce
 *   qu'elle contenait n'est alors plus a nous. Chaque lot porte un numero,
 *   garde avec lui : un lot renvoye (deux onglets qui reprennent le meme
 *   orphelin au meme instant) arrive avec le meme numero, et le serveur ne
 *   le compte qu'une fois.
 * Sans stockage (navigation privee stricte), la liste vit en memoire et part
 * a la sortie, comme le reste. */
const RL_CLE = "chang64:resultats:";
const RL_MAX = 100;
const RL_ONGLET = rlTirer();
let rlSuite = 0;              /* numero du prochain lot de cet onglet */
let rlMem = null;             /* sans stockage : le lot en cours, en memoire */

function rlTirer() {
  const a = "abcdefghjkmnpqrstuvwxyz23456789", s = [];
  let o = null;
  try { o = crypto.getRandomValues(new Uint8Array(10)); } catch (e) {}
  for (let k = 0; k < 10; k++) s.push(a[(o ? o[k] : Math.floor(Math.random() * 256)) % a.length]);
  return s.join("");
}
function rlLire(cle) {
  try {
    const v = JSON.parse(localStorage.getItem(cle));
    return v && typeof v.l === "string" && Array.isArray(v.r) ? v : null;
  } catch (e) { return null; }
}
function rlEcrire(cle, v) {
  try { if (v) localStorage.setItem(cle, JSON.stringify(v)); else localStorage.removeItem(cle); return true; } catch (e) { return false; }
}
/* Le lot de cet onglet : dans le stockage s'il y est, sinon en memoire. */
function rlCourant() { return rlMem || rlLire(RL_CLE + RL_ONGLET); }
function rlNouveau() { return { l: RL_ONGLET + (rlSuite++).toString(36), r: [], t: Date.now() }; }

/* Un resultat de plus : id "p123", ok 1 (reussi du premier coup) ou 0. */
function resultatNoter(id, ok) {
  const v = rlCourant() || rlNouveau();
  v.r.push([id, ok ? 1 : 0]); v.t = Date.now();
  rlMem = rlEcrire(RL_CLE + RL_ONGLET, v) ? null : v;
  if (v.r.length >= RL_MAX) resultatsEnvoyer();
}
function rlPoster(corps) {
  try {
    if (navigator.sendBeacon && navigator.sendBeacon("/api/resultat", new Blob([corps], { type: "application/json" }))) return true;
    if (typeof fetch === "function") { fetch("/api/resultat", { method: "POST", body: corps, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {}); return true; }
  } catch (e) {}
  return false;
}
/* Envoie un lot ; rend vrai s'il est parti (alors il n'est plus a garder). */
function rlEnvoyerLot(v) {
  if (!v || !v.r.length) return true;
  return rlPoster(JSON.stringify({ l: v.l, r: v.r.slice(0, RL_MAX) }));
}
function resultatsEnvoyer() {
  const v = rlCourant();
  if (!v || !v.r.length) return;
  if (rlEnvoyerLot(v)) { rlEcrire(RL_CLE + RL_ONGLET, null); rlMem = null; }
}
/* Les lots laisses par une page tuee avant d'avoir pu envoyer. Chacun est
   efface avant de partir : un autre onglet ne le reprendra pas. */
function resultatsReprendre() {
  let cles = [];
  try { for (let k = 0; k < localStorage.length; k++) { const c = localStorage.key(k); if (c && c.indexOf(RL_CLE) === 0 && c !== RL_CLE + RL_ONGLET) cles.push(c); } } catch (e) { return; }
  for (const c of cles) {
    const v = rlLire(c);
    rlEcrire(c, null);
    if (v && !rlEnvoyerLot(v)) rlEcrire(c, v);
  }
}

document.addEventListener("visibilitychange", () => { if (document.hidden) resultatsEnvoyer(); });
window.addEventListener("pagehide", resultatsEnvoyer);
setTimeout(resultatsReprendre, 3000);
