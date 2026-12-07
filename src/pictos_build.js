/* chang64 - pictogrammes des cartes (2026-11-19)
 *
 * Copyright (C) 2026 AlexZ1212 - GNU GPL v3 ou ulterieure, voir /LICENSE
 *
 * Une seule famille de dessins pour les cartes de Jouer, de Resoudre et
 * d'Explorer, et pour le menu. Regle voulue par Alexandre : un meme symbole a
 * la meme forme partout. Chaque picto reprend donc TEL QUEL le dessin d'une
 * medaille de badges-medailles.json (pions et eclair du duel, chrono, boussole...), ou suit leur
 * grammaire : pieces de l'auteur (pieces_browser.js) en aplat, piece
 * principale en bas a gauche, accent en haut a droite, un vrai vide entre
 * les deux (regle des medailles, design/badges/diagonale.js). Quatre dessins sont
 * propres a ce fichier (calendrier, lexique, attention, fiches), dans le
 * meme style : aplats, les jours dans la couleur du fond (--oeil). Le globe
 * et la puce viennent de Phosphor (voir plus bas).
 * Boite de 48 centree sur l'origine : viewBox="-24 -24 48 48".
 *
 * pictosSource() rend la ligne « const PICTOS={...}; » collee dans le script
 * de l'application par badges_build.js. */
const fs = require("fs"), path = require("path");
const M = require("./badges-medailles.json");
const src = fs.readFileSync(path.join(__dirname, "pieces_browser.js"), "utf8");
const PIECES = new Function(src.slice(src.indexOf("const PIECES="), src.indexOf("const PIECE_COLORS")) + ";return PIECES;")();
/* Contours (2026-11-22, remarque d'Alexandre : en aplat, la piece n'etait plus
   qu'une silhouette, sans le socle, le col ni la tete qu'on voit sur
   l'echiquier). Chaque forme de la piece porte un trait de la couleur des
   jours, peint SOUS son aplat (paint-order) : seule la moitie exterieure du
   trait se voit, la ou la forme recouvre la precedente, et la silhouette garde
   sa taille. Meme regle et meme epaisseur que les pieces des medailles
   (design/badges/contours.js ; tests/check_contours_pieces.js les compare).
   Piece « en creux » (creux) : les deux couleurs s'echangent. */
const CONTOUR = 1.4;   /* epaisseur visible, dans le repere de la piece (boite de 45) */
const trait = c => ' stroke="' + c + '" stroke-width="' + (2 * CONTOUR) + '" stroke-linejoin="round" paint-order="stroke"';
const piece = (t, x, y, s, creux) => {
  const plein = creux ? "var(--oeil)" : "currentColor", jour = creux ? "currentColor" : "var(--oeil)";
  return '<g fill="' + plein + '"' + trait(jour) + ' transform="translate(' + x + " " + y + ") scale(" + s + ') translate(-24 -24) scale(1.0667)">' +
    PIECES[t].map(f => (f.t === "circle" ? '<circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + f.r + '"' : '<path d="' + f.d + '"') + (f.fixe ? ' style="fill:' + jour + ';stroke:none"' : "") + "/>").join("") + "</g>";
};
/* Le dessin nu d'une medaille, sans son calage propre a la medaille ronde. */
/* Meme poids visuel partout : un dessin seul occupe 80 % de la boite, un dessin compose (piece + accent) toute la boite. */
const nu = k => M[k][1].replace(/<g data-cale="1" transform="[^"]*">/, "<g>");
const POIDS = { solved_1: 1.08, duel_gagne: 1, sprint_10: .86, debut_fini: .86 };
/* Le meme dessin, avec le decalage qui le met au milieu de sa medaille (le
   « translate » du calage) mais sans son agrandissement : pour un picto dont
   le dessin n'est pas centre de lui-meme (2026-12-06 : la cible d'« Exercices »
   depassait de sa boite a droite, la broche d'« Enfilade » etait trop haute). */
const centre = k => M[k][1].replace(/<g data-cale="1" transform="scale\([^)]*\) (translate\([^)]*\))">/, '<g transform="$1">');
/* c : vrai pour garder le centrage de la medaille. */
const glyphe = (k, c) => '<g transform="scale(' + (POIDS[k] || (/data-accent|scale(.6)/.test(M[k][1]) ? 1.06 : .8)) + ')">' + (c ? centre(k) : nu(k)) + "</g>";
const accent = (k, s) => '<g transform="translate(14.5 -14.5) scale(' + (s || .5) + ')">' + nu(k) + "</g>";
/* Dessins nouveaux (2026-11-19), dans le style des medailles : aplats, les
   jours se font dans la couleur du fond (--oeil). Boite de 48 centree. */
const O = 'style="fill:none;stroke:var(--oeil);stroke-linecap:round;stroke-linejoin:round;stroke-width:';
const DESSINS = {
  /* Calendrier : deux anneaux, un bandeau, six jours dont celui du jour, plein. */
  calendrier: '<g fill="currentColor"><rect x="-17" y="-14.500" width="34" height="33" rx="5"/><rect x="-10.800" y="-20" width="4.200" height="10" rx="2.100"/><rect x="6.600" y="-20" width="4.200" height="10" rx="2.100"/></g>' +
    '<path d="M-17 -4.500h34" ' + O + '2.400"/><path d="M-10.800 -14.500v3.400M6.600 -14.500v0M-6.600 -14.500v0" ' + O + '0"/>' +
    '<g fill="var(--oeil)"><rect x="-11.500" y="0" width="5.400" height="5.400" rx="1.300"/><rect x="-2.700" y="0" width="5.400" height="5.400" rx="1.300"/><rect x="6.100" y="0" width="5.400" height="5.400" rx="1.300"/><rect x="-11.500" y="8.300" width="5.400" height="5.400" rx="1.300"/><rect x="-2.700" y="8.300" width="5.400" height="5.400" rx="1.300"/></g>',
  /* Lexique : un livre ferme, son dos, deux lettres. */
  lexique: '<g fill="currentColor"><path d="M-12 -19h24a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4h-24a4.500 4.500 0 0 1-4.500-4.500v-29a4.500 4.500 0 0 1 4.500-4.500z"/></g>' +
    '<path d="M-10 -19v38" ' + O + '2.200"/><text x="3.500" y="5.500" text-anchor="middle" style="fill:var(--oeil);font-family:&quot;Source Serif 4&quot;,Georgia,serif;font-weight:600;font-size:17px">Aa</text>',
  /* Attention : le triangle des pieges. */
  attention: '<path fill="currentColor" d="M-2.900 -17.200a3.300 3.300 0 0 1 5.800 0l16.300 28.600a3.300 3.300 0 0 1-2.900 5h-32.600a3.300 3.300 0 0 1-2.900-5z"/><path d="M0 -6.500v9.500" ' + O + '3.600"/><circle cx="0" cy="9.800" r="2.300" fill="var(--oeil)"/>',
  /* Fiches : deux cartes empilees, un cavalier sur celle du dessus. */
  fiches: '<rect x="-9" y="-19" width="27" height="25" rx="4" fill="currentColor" opacity=".5"/><rect x="-18" y="-10.500" width="29" height="29" rx="4.500" fill="currentColor" stroke="var(--oeil)" stroke-width="2.400"/>'
};
/* Pictogrammes Phosphor (licence MIT, phosphoricons.com), boite de 256 ramenee
   a la boite de 48 centree. Choisis par Alexandre sur planche le 2026-11-22
   (design/pictos/planche-pictos.png). */
const phosphor = d => '<g transform="scale(.1875) translate(-128 -128)"><path fill="currentColor" d="' + d + '"/></g>';
/* Globe du joueur en ligne : le meme dessin que la ligne « Langue » du menu
   (template.html) ; tests/check_pictos_jouer.js verifie qu'ils ne divergent pas. */
const GLOBE_LANGUE = "M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm87.62,96H175.79C174,83.49,159.94,57.67,148.41,42.4A88.19,88.19,0,0,1,215.63,120ZM96.23,136h63.54c-2.31,41.61-22.23,67.11-31.77,77C118.45,203.1,98.54,177.6,96.23,136Zm0-16C98.54,78.39,118.46,52.89,128,43c9.55,9.93,29.46,35.43,31.77,77Zm11.36-77.6C96.06,57.67,82,83.49,80.21,120H40.37A88.19,88.19,0,0,1,107.59,42.4ZM40.37,136H80.21c1.82,36.51,15.85,62.33,27.38,77.6A88.19,88.19,0,0,1,40.37,136Zm108,77.6c11.53-15.27,25.56-41.09,27.38-77.6h39.84A88.19,88.19,0,0,1,148.41,213.6Z";
DESSINS.globe = phosphor(GLOBE_LANGUE);
/* Puce de l'ordinateur : « cpu », graisse pleine. Elle remplace la puce
   dessinee a la main (boitier, coeur et douze pattes), jugee peu jolie. */
DESSINS.puce = phosphor("M104,104h48v48H104Zm136,48a8,8,0,0,1-8,8H216v40a16,16,0,0,1-16,16H160v16a8,8,0,0,1-16,0V216H112v16a8,8,0,0,1-16,0V216H56a16,16,0,0,1-16-16V160H24a8,8,0,0,1,0-16H40V112H24a8,8,0,0,1,0-16H40V56A16,16,0,0,1,56,40H96V24a8,8,0,0,1,16,0V40h32V24a8,8,0,0,1,16,0V40h40a16,16,0,0,1,16,16V96h16a8,8,0,0,1,0,16H216v32h16A8,8,0,0,1,240,152ZM168,96a8,8,0,0,0-8-8H96a8,8,0,0,0-8,8v64a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8Z");
/* La coupe des tournois : une seule source, tournoi_ecrans.js (TN_COUPE). */
const TN_COUPE = fs.readFileSync(path.join(__dirname, "tournoi_ecrans.js"), "utf8").split('const TN_COUPE = "')[1].split('"')[0];
const FEUILLE_HAUT ="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34Zm-56,67.32a8,8,0,0,1-11.32,0L136,139.31V184a8,8,0,0,1-16,0V139.31l-10.34,10.35a8,8,0,0,1-11.32-11.32l24-24a8,8,0,0,1,11.32,0l24,24A8,8,0,0,1,157.66,149.66ZM152,88V44l44,44Z";
/* c : le centre de l'accent (14.5 par defaut). Un dessin Phosphor occupe presque
   toute sa boite : il se pose un peu plus pres du centre, sinon ses bords
   sortent de la boite de 48 et sont rognes (constate le 2026-11-22). */
const accentDessin = (d, s, c, y) => '<g transform="translate(' + (c || 14.5) + " " + (y == null ? -(c || 14.5) : y) + ") scale(" + s + ')">' + d + "</g>";
/* Les trois pictos faits main a deux dessins (ordinateur, enligne, pieges)
   suivent la regle des medailles, « en diagonale, avec un vrai vide »
   (refonte UI, lot 3, 2026-12-06, design/badges/diagonale.js) : la piece dans
   la case du bas a gauche, le petit dessin (17 de cote) dans celle du haut a
   droite, le tout centre. Leurs reglages sont calcules par
   design/refonte-ui/lots/3-medailles/pictos_main.js : ne pas les retoucher a la main. */
const P = {
  ordinateur: '<g transform="scale(1.06)">' + piece("n", -7.25, 8.194, .837) + accentDessin(DESSINS.puce, .405, 12.25, -13.5) + "</g>",
  /* Les deux pions etaient 2 unites trop bas dans la boite (2026-12-06, planche 19, accord d'Alexandre) : remontes au milieu. */
  ami: piece("p", -10, -.5, .92) + piece("p", 10, -.5, .92),
  enligne: '<g transform="scale(1.06)">' + piece("p", -8.19, 4.469, 1.063) + accentDessin(DESSINS.globe, .436, 11.31, -13.5) + "</g>",
  /* Les tournois (cartes de Jouer, tete de l'arene) : le pion d'« En ligne » et la coupe de tournoi_ecrans.js
     (TN_COUPE, celle de la ligne « Mes tournois » du menu). Bug vu par Alexandre le 2026-12-07 : la carte
     recomposait ce dessin a partir d'« En ligne » en cherchant le globe a son ancienne place ; depuis le
     lot 3 il n'y est plus, et la coupe se posait PAR-DESSUS le globe. Placements calcules par la regle des
     medailles : design/refonte-ui/lots/8-pictos/coupe_tournoi.js. */
  tournoi: '<g transform="scale(1.06)">' + piece("p", -8.19, 3.659, 1.063) + accentDessin(phosphor(TN_COUPE), .378, 11.31, -14.877) + "</g>",
  exercices: glyphe("solved_1", true),
  jour: '<g transform="scale(.94)">' + DESSINS.calendrier + "</g>",
  defi: glyphe("duel_gagne"),
  erreurs: glyphe("lec_rancunier"),
  /* Les trois cartes d'Analyser (2026-11-29, parties.js). Agrandies pour que le
     dessin fasse environ 40 px, comme ceux des cartes de Jouer (remarque
     d'Alexandre : meme taille d'icone dans les menus du meme niveau). */
  ana_parties: '<g transform="scale(1.27)">' + glyphe("lec_rancunier") + "</g>",
  /* « Charger une partie » : une feuille et une fleche vers le haut (Phosphor « file-arrow-up », graisse pleine).
     Refonte UI, lot 8, 2026-12-07, choix d'Alexandre sur la planche 34 (« fleche vers le haut car on charge une
     partie ») : la carte portait les fiches et le cavalier de la bibliotheque d'Explorer, un dessin pour deux sens. */
  ana_charger: '<g transform="scale(1.026)">' + phosphor(FEUILLE_HAUT) + "</g>",
  stylo: '<g transform="scale(1.33)">' + glyphe("solved_3000") + "</g>",
  /* Les erreurs a revoir d'Analyser (2026-12-02, choix d'Alexandre : dessins 1) :
     le plus grand dessin qui tienne entier dans sa boite, 44 sur 48, centre.
     Depuis le lot 3 de la refonte, une medaille a petit dessin est deja
     centree et haute de 44 : celle des erreurs en partie se pose telle quelle. */
  ana_err_partie: nu("lec_analyse"),
  ana_err_exercice: '<g transform="scale(1.12) translate(-2.67 -1.28)">' + nu("solved_1") + "</g>",
  ana_err_sprint: '<g transform="scale(1.129)">' + nu("sprint_10") + "</g>",
  sprint: glyphe("sprint_10"),
  coord: glyphe("coord_10"),
  finales: glyphe("eg_kp"),
  motif: glyphe("theme_knight_fork"),
  ouvertures: glyphe("ouv_5"),
  regles: glyphe("debut_fini"),
  lexique: '<g transform="scale(.92)">' + DESSINS.lexique + "</g>",
  /* Le triangle touchait le bord droit du cadre et y etait rogne (remarque
     d'Alexandre, 2026-11-22) : la regle le garde dans sa case, loin du bord. */
  pieges: '<g transform="scale(1.06)">' + piece("b", -8.25, 6.089, .938) + accentDessin(DESSINS.attention, .433, 11.25, -13.399) + "</g>",
  biblio: '<g transform="scale(.96)">' + DESSINS.fiches + piece("n", -3.500, 4.200, .52, true) + "</g>"
};
/* Les motifs de « Travailler un motif » (2026-11-24, choix A d'Alexandre :
   picto a gauche) : chaque tuile porte le dessin de la medaille de son motif,
   comme les cartes de Resoudre portent celui d'un badge. */
for (const k of ["winning_capture", "knight_fork", "pawn_fork", "pin", "skewer", "deflection", "double_attack", "quiet_move", "back_rank_mate", "mate_in_one", "mate_in_two", "mate_in_three"])
  if (M["theme_" + k]) P["motif_" + k] = glyphe("theme_" + k, true);
/* Poids (27/11) : les pieces reviennent dans beaucoup de pictos (le roi des
   trois mats, la dame, le pion...), et chacune y recopiait son trace entier.
   Chaque trace long (d="...") present au moins deux fois n'est plus ecrit
   qu'une fois, dans T ; les pictos portent \u0001 suivi de son numero, que
   la page remplace au chargement. Le dessin rendu est le meme, caractere pour
   caractere (tests/check_correctifs_2711.js le verifie). */
function pictosSource() {
  const vus = new Map();
  for (const v of Object.values(P)) for (const m of v.matchAll(/ d="([^"]{120,})"/g)) vus.set(m[1], (vus.get(m[1]) || 0) + 1);
  const T = [...vus].filter(([, n]) => n > 1).map(([d]) => d);
  const Q = {};
  for (const [k, v] of Object.entries(P)) Q[k] = v.replace(/ d="([^"]{120,})"/g, (x, d) => { const i = T.indexOf(d); return i < 0 ? x : ' d="\u0001' + i + '"'; });
  if (!T.length) return "const PICTOS=" + JSON.stringify(P) + ";";
  return "const PICTOS=(function(p,t){for(const k in p)p[k]=p[k].replace(/\\u0001(\\d+)/g,function(x,i){return t[+i];});return p;})(" + JSON.stringify(Q) + "," + JSON.stringify(T) + ");";
}
module.exports = { pictosSource, PICTOS: P, GLOBE_LANGUE };
