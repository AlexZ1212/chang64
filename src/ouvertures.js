/* ==========================================================
   ENTRAINEUR D'OUVERTURES, LA PORTE D'ENTREE (2026-12-06, chantier 12)
   ========================================================== */
/* Le joueur recite les premiers coups d'une ouverture ; le site le reprend
   des qu'il sort de sa ligne. Decisions d'Alexandre du 06/12 (QCM, A
   partout) : carte dans Resoudre juste avant les Finales ; six ouvertures,
   trois par couleur ; l'ordinateur varie au hasard parmi nos lignes ;
   repetition espacee (1, 3, 7, 21 jours), tout sur l'appareil.
   Ici, au demarrage : l'etat garde sur l'appareil, la ligne d'etat de la
   carte, les liens (#ouvertures=<id>, fin des chapitres 20 et 21, pages des
   ouvertures). L'ecran est le lot « ouvertures » (ouvertures_ecran.js),
   charge au premier clic ; ses textes sont dans data/entraineur-<langue>.json
   (entraineur_build.js).
   Etat (localStorage « chang64:ouvertures ») :
     l : { "<ouverture>:<ligne>": { p: palier 0 a 4, due: date du retour } }
     m : { "<ouverture>|<coups d'avant>": 1 } coups du joueur deja montres
     d : derniere ouverture ouverte
   Une ligne est sue au palier 4 ; une ouverture est sue quand toutes ses
   lignes le sont (medailles a 1, 3 et 6 ouvertures sues). */
const OUV_LIGNES = __OUV_LIGNES__;
const OUV_CLE = "chang64:ouvertures";
const OUV_PALIERS = [1, 3, 7, 21];
function ouvEtat() {
  try {
    const e = JSON.parse(localStorage.getItem(OUV_CLE) || "null");
    if (e && e.v === 1) { e.l = e.l || {}; e.m = e.m || {}; return e; }
  } catch (x) {}
  return { v: 1, l: {}, m: {} };
}
function ouvGarder(e) { try { localStorage.setItem(OUV_CLE, JSON.stringify(e)); } catch (x) {} }
/* Lignes sues, lignes a revoir (deja jouees et revenues), ouvertures sues. */
function ouvBilan(e) {
  e = e || ouvEtat();
  const now = Date.now(), b = { lignes: 0, sues: 0, revoir: 0, ouvSues: 0, par: {} };
  for (const id in OUV_LIGNES) {
    let sues = 0;
    for (let k = 0; k < OUV_LIGNES[id]; k++) {
      const l = e.l[id + ":" + k];
      b.lignes++;
      if (l && l.p >= 4) sues++;
      if (l && l.due <= now) b.revoir++;
    }
    b.sues += sues;
    b.par[id] = sues;
    if (sues === OUV_LIGNES[id]) b.ouvSues++;
  }
  return b;
}
function ouvCarte(msg) {
  const s = $("subSolveOuvertures");
  if (!s) return;
  if (msg) { s.textContent = msg; return; }
  const b = ouvBilan();
  s.textContent = t("{n}/{total} lines known", { n: b.sues, total: b.lignes }) + (b.revoir ? " | " + t("{n} to review now", { n: b.revoir }) : "");
}
/* Ouvre l'entraineur, sur une ouverture precise si on la donne. */
function ouvOuvrir(id) {
  return lotCharger("ouvertures").then(ok => ok && typeof ouvEcranPret === "function" ? ouvEcranPret() : false).then(ok => {
    /* Hors ligne, lot jamais venu : Resoudre, et la raison sur la carte. */
    if (!ok) { if (mode !== "puzzles") setMode("puzzles"); ouvCarte(t("No connection. Check your network and try again.")); return false; }
    setMode("ouvertures", { id: OUV_LIGNES[id] ? id : null });
    if (typeof goTop === "function") goTop();
    return true;
  });
}
if ($("cardSolveOuvertures")) $("cardSolveOuvertures").onclick = () => ouvOuvrir();
/* La ligne d'etat suit le menu de Resoudre. */
abonner("ecran", "ouvertures", { apres() { if (mode === "puzzles") ouvCarte(); } });
/* #ouvertures=<id> : liens des pages d'ouvertures. */
abonner("lien:lire", "ouvertures", { avant(e) {
  const m = (location.hash || "").match(/[#&]ouvertures(?:=([a-z0-9]+))?$/);
  if (m) e.remplacer({ kind: "ouvertures", id: m[1] || null });
} });
abonner("lien:appliquer", "ouvertures", { avant(e) {
  const d = e.args[0];
  if (!d || d.kind !== "ouvertures") return;
  ouvOuvrir(d.id);
  e.remplacer(true);
} });
ouvCarte();
