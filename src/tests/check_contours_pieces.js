/* Verification automatique de chang64.
   Lancement : node tests/check_contours_pieces.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ajustements d'Alexandre du 22/11/2026 :
   - les pieces des pictogrammes (cartes de Jouer, Resoudre, Explorer) et des
     medailles etaient des silhouettes d'un seul bloc ; chaque forme de la
     piece porte desormais un trait de la couleur des jours, peint sous son
     aplat, qui laisse voir le socle, le col et la tete comme sur l'echiquier ;
   - sur une medaille, les jours du dessin sont de vrais creux (le symbole sert
     de masque) et non plus une couleur unie posee sur le degrade : le badge
     « Tondu » montrait une tache claire autour de la tete du mouton ;
   - le triangle du picto « Pieges d'ouverture » touchait le bord droit de son
     cadre et y etait rogne. */
const path = require("path"), fs = require("fs");
const { ouvrir, SITE } = require("./outils/page_langue.js");
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const compte = (s, re) => (s.match(re) || []).length;
const REPERE = /translate\(-24 -24\) scale\(1\.0667\)/g;

(async () => {
  console.log("--- Pictogrammes des cartes ---");
  const { PICTOS } = require("../pictos_build.js");
  const tous = Object.values(PICTOS).join("");
  const AVEC = ["ordinateur", "ami", "enligne", "exercices", "finales", "motif", "pieges", "biblio"];
  T("huit pictos portent une piece", AVEC.every(n => PICTOS[n].includes("scale(1.0667)")), AVEC.filter(n => !/scale\(1\.0667\)/.test(PICTOS[n])).join());
  const groupes = compte(tous, REPERE), traits = compte(tous, /<g fill="[^"]*" stroke="[^"]*" stroke-width="[\d.]+" stroke-linejoin="round" paint-order="stroke" transform="[^"]*translate\(-24 -24\) scale\(1\.0667\)">/g);
  /* 24/11 : les pictos des motifs (motif_*) reprennent les medailles, avec leurs pieces : plus de 9. */
  T("chaque piece d'un picto a ses contours (" + groupes + " pieces)", groupes >= 9 && traits === groupes, traits + " sur " + groupes);
  T("le trait a la couleur des jours, la piece celle du theme", /<g fill="currentColor" stroke="var\(--oeil\)"/.test(PICTOS.ordinateur) && !/#[0-9a-fA-F]{3,6}/.test(tous));
  T("l'oeil et le naseau du cavalier n'ont pas de trait", compte(PICTOS.ordinateur, /style="fill:var\(--oeil\);stroke:none"/g) === 2);
  T("piece en creux (Bibliotheque) : les deux couleurs s'echangent, l'oeil se voit", /<g fill="var\(--oeil\)" stroke="currentColor"/.test(PICTOS.biblio) && compte(PICTOS.biblio, /style="fill:currentColor;stroke:none"/g) === 2);
  /* Les pieces : un groupe dans le repere 45 -> 48. Un autre dessin peut porter le meme jour autour de lui
     (l'eclair des duels, refonte UI, lot 8, 2026-12-07) : il est ecrit dans son propre repere (boite de
     256), son trait est donc mesure une fois ramene a la boite de 48, et doit faire la meme epaisseur. */
  const epais = [...new Set((tous.match(/stroke-width="([\d.]+)" stroke-linejoin="round" paint-order="stroke"(?= transform="[^"]*translate\(-24 -24\) scale\(1\.0667\)")/g) || []))];
  T("une seule epaisseur de contour partout", epais.length === 1, epais.join(" | "));
  const autres = [...tous.matchAll(/stroke-width="([\d.]+)" stroke-linejoin="round" paint-order="stroke" transform="(?![^"]*translate\(-24 -24\) scale\(1\.0667\))[^"]*?scale\(([\d.]+)\) translate\(-128 -128\)"/g)].map(m => Math.round(m[1] * m[2] * 100) / 100);
  const hors = (tous.match(/stroke-width="[\d.]+" stroke-linejoin="round" paint-order="stroke"/g) || []).length - (tous.match(/stroke-width="[\d.]+" stroke-linejoin="round" paint-order="stroke"(?= transform="[^"]*translate\(-24 -24\) scale\(1\.0667\)")/g) || []).length;
  T("un dessin qui n'est pas une piece porte un jour de la meme epaisseur, une fois a l'echelle", autres.length === hors && autres.every(e => e === 2.8), autres.join(" | ") + " (" + hors + ")");

  console.log("--- Picto « Pieges d'ouverture » ---");
  {
    /* Le triangle : sommets arrondis, etendue ± 19,6 (largeur) et -18,9 (haut) dans sa boite. */
    const m = /^<g transform="scale\(([\d.]+)\)">[\s\S]*<g transform="translate\(([\d.]+) -([\d.]+)\) scale\(([\d.]+)\)"><path fill="currentColor" d="M-2\.900 -17\.200/.exec(PICTOS.pieges);
    const droite = m ? (+m[2] + 19.6 * +m[4]) * +m[1] : 99, haut = m ? (+m[3] + 18.9 * +m[4]) * +m[1] : 99;
    T("le triangle tient dans le cadre de 24 avec une marge", !!m && droite <= 23 && haut <= 23, "droite " + droite.toFixed(2) + ", haut " + haut.toFixed(2));
    T("il ne touche pas le fou", !!m && (+m[2] - 19.6 * +m[4]) * +m[1] > 2.5, m && ((+m[2] - 19.6 * +m[4]) * +m[1]).toFixed(2));
  }

  console.log("--- Medailles : les pieces ---");
  const M = JSON.parse(fs.readFileSync(path.join(SITE, "data", "badges-medailles.json"), "utf8"));
  const ids = Object.keys(M).filter(k => Array.isArray(M[k]));
  const C = require("../../design/badges/contours.js");
  const avecPiece = ids.filter(k => /scale\(1\.0667\)/.test(M[k][1]));
  /* Piece claire, « en creux » (refonte UI, lot 2, 2026-12-06 : le cavalier clair de la medaille
     des duels) : memes contours, les deux couleurs echangees, comme dans les pictos. */
  const CREUX = new RegExp('<g fill="var\\(--oeil\\)" stroke="currentColor" stroke-width="' + (2 * C.VISIBLE) + '" stroke-linejoin="round" paint-order="stroke"[^>]*translate\\(-24 -24\\) scale\\(1\\.0667\\)">', "g");
  const sansTrait = avecPiece.filter(k => compte(M[k][1], REPERE) !== compte(M[k][1], C.DEJA) + compte(M[k][1], CREUX));
  T(avecPiece.length + " medailles portent une piece, toutes ont leurs contours", avecPiece.length >= 80 && sansTrait.length === 0, sansTrait.join(","));
  /* Refonte UI, lot 8 (2026-12-07, planche 37, « A, deux pions et un eclair ») : les deux cavaliers du
     lot 2 « ne vont pas du tout ». Deux pions sombres, avec leurs contours, et un eclair entre eux.
     L'eclair seul est le dessin de la medaille « Eclair » (victoire en blitz) : les deux medailles
     partagent le trace de l'eclair, pas le dessin. */
  const ECLAIR = (/ d="([^"]+)"/.exec(M.jeu_blitz[1]) || [])[1] || "?";
  T("medaille des duels : deux pions et un eclair entre eux", compte(M.duel_gagne[1], CREUX) === 0 && compte(M.duel_gagne[1], C.DEJA) === 2 && compte(M.duel_gagne[1], /<circle cx="22\.5" cy="13\.53" r="5\.53"\/>/g) === 2 && M.duel_gagne[1].includes(' d="' + ECLAIR + '"') && !/scale\(-/.test(M.duel_gagne[1]) && !/M128,12l12,26V150/.test(M.duel_gagne[1]), M.duel_gagne[1].slice(0, 200));
  T("...ce n'est pas le dessin de la medaille du blitz, ni celui d'une autre medaille", M.duel_gagne[1] !== M.jeu_blitz[1] && ids.filter(k => M[k][1] === M.duel_gagne[1]).length === 1);
  T("...l'eclair a un jour autour de lui, qui le detache des pions", /<g fill="currentColor" stroke="var\(--oeil\)" stroke-width="[0-9.]+" stroke-linejoin="round" paint-order="stroke" transform="translate\([-0-9. ]+\) scale\([0-9.]+\) translate\(-128 -128\)"><path d="M213\.85,125\.46/.test(M.duel_gagne[1]));
  /* Lot 10 (2026-12-07, planche 41, choix A d'Alexandre) : le dessin des duels decline sur les medailles
     des duels entre membres. « Duel remporte » : les deux pions et l'eclair, plus une etoile ; « Match
     retour » : les deux pions des duels a la place des derniers cavaliers face a face, meme fleche. */
  const PION = /<circle cx="22\.5" cy="13\.53" r="5\.53"\/>/g, CAVALIER = /M14\.4,33\.1h20\.67/;
  T("« Duel remporte » : le dessin des duels et une etoile", M.mb_defi_gagne[1].includes(M.duel_gagne[1]) && compte(M.mb_defi_gagne[1], PION) === 2 && /translate\(-128 -128\)"><path d="M234\.29,114\.85/.test(M.mb_defi_gagne[1]) && !/M231\.4,44\.34/.test(M.mb_defi_gagne[1]), M.mb_defi_gagne[1].slice(0, 160));
  T("« Match retour » : deux pions et la fleche qui boucle, plus aucun cavalier", compte(M.mp_revanche[1], PION) === 2 && compte(M.mp_revanche[1], C.DEJA) === 2 && !CAVALIER.test(M.mp_revanche[1]) && M.mp_revanche[1].includes('<path d="M24,128A72.08,72.08,0,0,1,96,56h96V40'));
  T("...deux dessins qu'aucune autre medaille ne porte", ["mb_defi_gagne", "mp_revanche"].every(m => ids.filter(k => M[k][1] === M[m][1]).length === 1));
  T("rien ne reste a traiter (contours.js)", ids.every(k => C.contours(M[k][1]) === M[k][1]));
  T("meme trait que dans les pictos", epais.length === 1 && C.TRAIT.includes(epais[0]) && tous.includes(C.TRAIT), C.TRAIT);
  const yeux = ids.filter(k => /<g fill="currentColor" stroke[^>]*>(?:<(?:path|circle)[^>]*\/>)*<path[^>]*style="fill:var\(--oeil\)"\/>/.test(M[k][1]));
  T("l'oeil du cavalier n'a de trait dans aucune medaille", yeux.length === 0 && /style="fill:var\(--oeil\);stroke:none"/.test(M.theme_knight_fork[1]), yeux.join(","));
  T("aucune medaille n'a de detail a demi transparent", ids.every(k => !/opacity/.test(M[k][1])));
  const source = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "design", "badges", "symboles.json"), "utf8"));
  const ecarts = ids.filter(k => source[k] && source[k].s !== M[k][1]);
  T("la source des dessins (symboles.json) dit la meme chose", ids.filter(k => source[k]).length > 250 && ecarts.length === 0, ecarts.slice(0, 6).join(","));
  const fabrique = fs.readFileSync(path.join(__dirname, "..", "..", "design", "badges", "symboles.js"), "utf8");
  T("la fabrique ecrit elle-meme les contours (P et MK)", compte(fabrique, /<g fill="currentColor"\$\{TRAIT\} transform=/g) === 2 && /style="fill:var\(--oeil\);stroke:none"/.test(fabrique));

  console.log("--- Medailles : de vrais creux ---");
  const w = await ouvrir("fr", { attente: 1500, fetch: true });
  await w.eval("bxCharger()"); await attendre(300);
  const d = w.document, boite = d.createElement("div");
  const dessin = (id, gagne) => { boite.innerHTML = w.eval("bxMedaille(" + JSON.stringify(id) + "," + gagne + ")"); return boite.firstChild; };
  let svg = dessin("lec_tondu", true), brut = boite.innerHTML;
  const masque = svg.querySelector("mask");
  T("la medaille porte un masque, le symbole est dedans", !!masque && masque.innerHTML.includes("M236.52,187.09") && /--oeil:\s*#000/.test(masque.innerHTML) && /color:\s*#fff/.test(masque.innerHTML));
  const graves = [...svg.querySelectorAll("rect.bx-grave,rect.bx-relief")];
  T("gravure et relief passent par ce masque", graves.length === 2 && graves.every(r => r.getAttribute("mask") === "url(#" + masque.id + ")"), graves.map(r => r.getAttribute("mask")).join());
  T("le symbole n'est dessine qu'une fois, dans le masque", compte(brut, /M236\.52,187\.09/g) === 1);
  T("plus aucun jour peint d'une couleur unie de la face", !/--oeil:\s*(#(?!000)|transparent)/.test(brut) && !brut.includes("--oeil:#C07A47"), (brut.match(/--oeil:[^;"]+/g) || []).join());
  T("la gravure garde la couleur du metal (bronze)", svg.querySelector("rect.bx-grave").getAttribute("fill") === "#4A2410");
  T("le relief clair est decale d'un demi-pixel", /translate\(0 \.9\)/.test(svg.querySelector("rect.bx-relief").getAttribute("transform")) && svg.querySelector("rect.bx-relief").getAttribute("fill") === "#fff");
  const autre = dessin("lec_tondu", true).querySelector("mask").id;
  T("deux medailles n'ont jamais le meme masque", autre !== masque.id && /^bxm\d+m$/.test(autre), masque.id + " / " + autre);
  svg = dessin("eg_kp", false);
  T("medaille pas encore gagnee : sombre, gravee par le meme masque, sans relief", svg.classList.contains("bx-ombre") && !svg.querySelector(".bx-relief") && svg.querySelector(".bx-grave").getAttribute("mask") === "url(#" + svg.querySelector("mask").id + ")");
  svg = dessin("inconnu_xyz", true);
  T("badge sans dessin : une medaille vide, sans erreur", !!svg && svg.querySelector("mask").textContent === "");
  T("le reflet de la medaille gagnee est toujours la", !!dessin("solved_1", true).querySelector(".bx-reflet"));
  w.close();

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
