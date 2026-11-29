/* chang64 - le rythme des invitations (2026-11-29, lot 5A du plan « capacite
 * a grandir », design/capacite/etat-des-lieux.md)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * AVANT. La page d'un membre demandait « ai-je une invitation ? »
 * (directGuetter, direct_ecran.js : /api/partie/invitations, qui rend aussi
 * ses parties par correspondance) toutes les 30 secondes, ou qu'il soit :
 * 60 requetes par demi-heure, la plus grosse part des requetes d'un membre
 * dans le quota gratuit de Cloudflare.
 *
 * MAINTENANT. Le rythme depend de ce que fait le membre :
 *   - 30 secondes sur l'onglet Jouer (Jouer, contre l'ordinateur, contre un
 *     ami) : c'est la qu'il attend une partie ;
 *   - 2 minutes ailleurs ;
 *   - 5 minutes apres un quart d'heure sans toucher a la page ; le premier
 *     geste suivant fait verifier aussitot si le delai normal est passe ;
 *   - aucune verification reguliere s'il n'a ni ami (ni demande d'ami recue)
 *     ni partie en cours : personne ne l'attend vraiment.
 * Dans tous les cas, on verifie a l'arrivee (direct_ecran.js), au retour sur
 * l'onglet du navigateur (direct_ecran.js) et en revenant sur Jouer (ici) :
 * une invitation finit toujours par arriver. Les notifications de la
 * correspondance (notifs.js) ne dependent pas de ce rythme : le serveur les
 * envoie lui-meme.
 *
 * Rien ne s'affiche autrement : seuls les moments de verification changent.
 * directGuetter garde son anti-rebond de 20 secondes et ses refus (onglet
 * cache, partie en direct a l'ecran, visiteur sans compte). */
const GUET_JOUER = 30e3, GUET_AILLEURS = 120e3, GUET_ENDORMI = 300e3, GUET_SOMMEIL = 15 * 60e3;
const GUET_ECRANS_JOUER = ["jouer", "play", "friend"];
let guetGeste = Date.now();   /* dernier geste du joueur sur la page */
let guetVite = false;         /* une invitation attend une fenetre libre : repasser dans 30 s */

/* Le delai entre deux verifications, d'apres l'etat du joueur. Pure : les
   tests la verifient sans page. s = { jouer, inactif (ms), seul }. */
function guetDelai(s) {
  if (s.seul) return Infinity;
  if (s.inactif >= GUET_SOMMEIL) return GUET_ENDORMI;
  return s.jouer ? GUET_JOUER : GUET_AILLEURS;
}
function guetSurJouer() {
  try { return GUET_ECRANS_JOUER.includes(mode); } catch (e) { return false; }
}
/* Ni ami ni partie en cours. Dans le doute (liste d'amis pas encore lue,
   ou illisible), on fait comme s'il en avait : mieux vaut une requete de
   trop qu'une invitation manquee. */
function guetSeul() {
  try {
    if (!cp) return false;
    if (directId || directHasard) return false;
    if (typeof corrParties !== "undefined" && corrParties.length) return false;
    if (!(cpaListe && cpaPour === cp.pseudo)) return false;
    return !cpListe(cpaListe.amis).length && !cpListe(cpaListe.demandes).length;
  } catch (e) { return false; }
}
/* Une invitation est arrivee pendant qu'une fenetre de felicitations etait a
   l'ecran (directGuetter) : on repassera au plus tard dans 30 secondes. */
function guetRepasser() { guetVite = true; }
function guetTic() {
  const now = Date.now();
  let d = guetDelai({ jouer: guetSurJouer(), inactif: now - guetGeste, seul: guetSeul() });
  if (guetVite) d = Math.min(d, GUET_JOUER);
  if (now - directGuet < d) return;
  guetVite = false;
  directGuetter();
}
function guetToucher() { guetGeste = Date.now(); }
/* Arrivee sur l'ecran Jouer (corr.js) : la liste des parties y est relue
   tout de suite, comme avant, sans l'anti-rebond de 20 secondes. */
function guetRetourJouer() { directGuet = 0; directGuetter(); }

if (DIRECT_OUVERT && document.getElementById("directPanel")) {
  /* Un tic toutes les 5 secondes ne coute rien : il ne fait que comparer des
     heures ; la requete ne part que quand le delai est passe. */
  setInterval(guetTic, 5000);
  for (const ev of ["pointerdown", "keydown", "touchstart", "wheel"])
    window.addEventListener(ev, guetToucher, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) guetToucher(); });
  /* Retour sur Jouer depuis un autre onglet du site : on verifie aussitot.
     L'ecran « jouer » lui-meme est servi par corr.js (guetRetourJouer). */
  abonner("ecran", "guet", {
    avant() { return { jouer: guetSurJouer() }; },
    apres(e, g) { if (!g.jouer && guetSurJouer() && e.args[0] !== "jouer") directGuetter(); }
  });
}
