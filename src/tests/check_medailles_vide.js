/* Verification automatique de chang64.
   Lancement : node tests/check_medailles_vide.js

   Ce que ce test garde (2026-12-06, refonte UI, lot 3, choix d'Alexandre :
   « en diagonale, avec un vrai vide ») :
   - toute medaille qui porte un petit dessin (data-accent) est composee par
     la regle (design/badges/diagonale.js) : un sujet, un petit dessin, un
     calage qui ne fait que grandir le tout ;
   - les deux dessins ne se touchent jamais : au moins 2,6 unites de vide,
     mesurees sur ce que le masque de la medaille grave ;
   - le petit dessin a la meme taille partout (16 a 18 unites) ;
   - un sujet plus large que haut garde de la largeur (choix B, planche 16) ;
   - recomposer une medaille rend le meme dessin (la regle est stable) ;
   - les cartes qui reprennent ces dessins, et les trois faites main de la
     meme famille (ordinateur, enligne, pieges), tiennent dans leur boite de
     48, centrees, avec le meme vide. */
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "..");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + JSON.stringify(d) : "")); } };
const M = JSON.parse(fs.readFileSync(path.join(R, "badges-medailles.json"), "utf8"));
let D = null;
try { D = require(path.join(R, "..", "design", "badges", "diagonale.js")); } catch (e) {}
const ids = Object.keys(M).filter(k => Array.isArray(M[k]) && /<g data-accent="1"/.test(M[k][1]));
const FORME = /^<g data-cale="1" transform="scale\([\d.]+\) translate\(0\.00 0\.00\)"><g data-sujet="1" transform="translate\([-\d.]+ [-\d.]+\) scale\([\d.]+\) translate\([-\d.]+ [-\d.]+\)">[\s\S]+<\/g><g data-accent="1" transform="translate\([-\d.]+ [-\d.]+\) scale\([\d.]+\) translate\([-\d.]+ [-\d.]+\)">[\s\S]+<\/g><\/g>$/;
const a2 = x => Math.round(x * 100) / 100;

(async () => {
  console.log("--- Les medailles a petit dessin suivent la regle ---");
  T("au moins 110 medailles portent un petit dessin (" + ids.length + ")", ids.length >= 110);
  const hors = ids.filter(id => !FORME.test(M[id][1]));
  T("chacune a la forme de la regle : calage, sujet, petit dessin", hors.length === 0, hors.slice(0, 8));
  T("le calage ne deplace rien : le dessin nu est centre", ids.every(id => /^<g data-cale="1" transform="scale\([\d.]+\) translate\(0\.00 0\.00\)">/.test(M[id][1])));

  console.log("--- Un vrai vide entre les deux dessins ---");
  T("sharp disponible, la regle se charge", !!D);
  if (D) {
    /* Un meme dessin sert parfois a plusieurs medailles : mesure une seule fois. */
    const vu = new Map(), serres = [], tailles = [];
    for (const id of ids) {
      const s = M[id][1];
      if (!vu.has(s)) vu.set(s, await D.mesurer(s));
      const m = vu.get(s), cote = Math.max(m.accent.w, m.accent.h);
      if (m.vide < D.VIDE) serres.push([id, a2(m.vide)]);
      if (cote < 16 || cote > 18) tailles.push([id, a2(cote)]);
    }
    T("au moins " + D.VIDE + " unites de vide sur les " + ids.length + " medailles", serres.length === 0, serres.slice(0, 8));
    T("le petit dessin a la meme taille partout (16 a 18)", tailles.length === 0, tailles.slice(0, 8));
    const larges = ["tn_vainqueur", "err_50", "lec_tondu", "ch_regles", "mk_promotion"].filter(id => M[id]).map(id => [id, a2(vu.get(M[id][1]).sujet.w)]);
    T("les dessins plus larges que hauts gardent de la largeur (plus de 29)", larges.length === 5 && larges.every(l => l[1] > 29), larges);

    console.log("--- La regle est stable ---");
    const instables = [];
    for (const id of ["ouv_gambit_dame", "ch_regles", "solved_250", "tn_vainqueur", "theme_knight_fork", "eg_kp"]) if (M[id] && (await D.composer(M[id][1])).s !== M[id][1]) instables.push(id);
    T("recomposer une medaille rend le meme dessin", instables.length === 0, instables);

    console.log("--- Les cartes qui portent ces dessins ---");
    const P = require(path.join(R, "pictos_build.js")).PICTOS;
    const MAIN = ["ordinateur", "enligne", "pieges"];
    const composes = Object.keys(P).filter(k => MAIN.includes(k) || /data-accent="1"/.test(P[k]));
    T("les cartes a deux dessins sont la (" + composes.length + ")", composes.length >= 16 && ["finales", "motif", "ana_err_partie", "motif_pin", "motif_mate_in_one"].every(k => composes.includes(k)), composes);
    const dehors = [], decentres = [];
    for (const k of composes) {
      const e = await D.encre(P[k]);
      if (Math.max(-e.x0, e.x1, -e.y0, e.y1) > 24.01) dehors.push([k, a2(e.x0), a2(e.x1), a2(e.y0), a2(e.y1)]);
      if (Math.abs(e.cx) > .3 || Math.abs(e.cy) > .3) decentres.push([k, a2(e.cx), a2(e.cy)]);
    }
    T("aucune ne depasse de sa boite de 48", dehors.length === 0, dehors);
    T("toutes sont centrees dans leur boite", decentres.length === 0, decentres);
    /* Les trois faites main : la piece, puis le petit dessin (dernier groupe place). */
    const main = [];
    for (const k of MAIN) {
      const s = P[k], dedans = s.replace(/^<g transform="scale\([^)]*\)">([\s\S]*)<\/g>$/, "$1"), i = dedans.lastIndexOf('<g transform="translate('), tete = s.slice(0, s.indexOf(">") + 1);
      const a = await D.encre(tete + dedans.slice(0, i) + "</g>"), b = await D.encre(tete + dedans.slice(i) + "</g>");
      main.push([k, a2(D.ecart(a.m, b.m)), a2(Math.max(b.w, b.h))]);
    }
    T("ordinateur, enligne, pieges : au moins " + D.VIDE + " de vide", main.every(m => m[1] >= D.VIDE), main);
    T("ordinateur, enligne, pieges : le petit dessin a la taille des autres (17 a 19 dans la carte)", main.every(m => m[2] >= 17 && m[2] <= 19), main);
    /* 2026-12-06, remarque d'Alexandre : la cible d'« Exercices » depassait de
       sa boite a droite et n'etait pas au milieu, la broche d'« Enfilade »
       etait trop haute. La carte et les douze tuiles de « Travailler un
       motif » gardent le centrage de leur medaille. */
    /* « Contre un ami » : les deux pions etaient 2 unites trop bas (meme jour, planche 19). */
    const tuiles = ["exercices", "ami"].concat(Object.keys(P).filter(k => /^motif_/.test(k))), pasAuMilieu = [], sortis = [];
    for (const k of tuiles) {
      const e = await D.encre(P[k]);
      if (Math.max(-e.x0, e.x1, -e.y0, e.y1) > 24.01) sortis.push([k, a2(e.x0), a2(e.x1), a2(e.y0), a2(e.y1)]);
      if (Math.abs(e.cx) > .3 || Math.abs(e.cy) > .3) pasAuMilieu.push([k, a2(e.cx), a2(e.cy)]);
    }
    T("« Exercices », « Contre un ami » et les douze tuiles de motifs tiennent dans leur boite (" + tuiles.length + ")", tuiles.length === 14 && sortis.length === 0, sortis);
    T("« Exercices », « Contre un ami » et les douze tuiles de motifs sont au milieu de leur boite", pasAuMilieu.length === 0, pasAuMilieu);
    /* La medaille « Batisseur » (milieu_fini) n'etait jamais passee par l'outil
       de calage (design/badges/ajuster.js) : son marteau etait a 2,25 a droite
       et 0,75 trop haut. */
    {
      const e = await D.encre(M.milieu_fini[1]);
      T("« Batisseur » est calee, son marteau au milieu de la medaille", /^<g data-cale="1" transform="scale\(1\.000\) translate\(-2\.25 0\.75\)">/.test(M.milieu_fini[1]) && Math.abs(e.cx) <= .3 && Math.abs(e.cy) <= .3, [a2(e.cx), a2(e.cy)]);
    }
  }
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})();
