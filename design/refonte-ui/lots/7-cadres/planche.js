/* Refonte UI, lot 7 « cadres » (2026-12-06) : planche 29.

   1. Telephone, fait : un bloc (la boite « A toi de jouer. », un bouton, un
      tableau) a la meme largeur partout, celle de la feuille de partie (de 25
      a 335 sur un telephone de 360). Avant et apres, sur le site construit.
   2. Ordinateur, deux questions : le menu de Resoudre (760 quand Jouer et
      Analyser prennent 1080) et la colonne etroite (860 pour Apprendre, 760
      pour les ecrans sans echiquier). Les propositions sont des essais poses
      dans le Chrome du banc (essais.js), rien n'est code.

     cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/7-cadres/scenes.js
          --largeurs=360,1280 --langues=fr,de --echelle=2 --sortie=../design/refonte-ui/captures/lot7-avant   (site d'avant)
          ... --sortie=../design/refonte-ui/captures/lot7-apres                                        (site du lot)
     CADRES_ESSAI=r2 (puis r4, c760, c860) ... --familles=colonnes --largeurs=1280 --sortie=../design/refonte-ui/captures/lot7-essai-r2
     cd src && node -r <pont des modules> ../design/refonte-ui/lots/7-cadres/planche.js

   La planche s'arrete (« ECARTS ») si un bloc du telephone n'est pas a 25 et
   310 de large apres, si quoi que ce soit a bouge sur ordinateur, si une page
   depasse de l'ecran ou si un essai n'a pas la largeur annoncee. */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const CAP = d => path.join(RACINE, "design", "refonte-ui", "captures", d);
const lire = (d, fam, f, lang, L) => JSON.parse(fs.readFileSync(path.join(CAP(d), fam, f + "_" + lang + "_" + L + ".json"), "utf8"));
const scene = (d, fam, f, lang, L) => lire(d, fam, f, lang, L).scene || {};
/* Recadre une capture (prise a 2 pixels par point) : x, y, l, h en points d'ecran. */
async function coupe(d, fam, f, lang, L, x, y, l, h) {
  const src = path.join(CAP(d), fam, f + "_" + lang + "_" + L + ".png"), dest = path.join(CAP("lot7-coupes"), [d, f, lang, L, Math.round(y), Math.round(h)].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const m = await sharp(src).metadata(), k = m.width / L;
  const top = Math.max(0, Math.round(y * k)), haut = Math.min(Math.round(h * k), m.height - top);
  await sharp(src).extract({ left: Math.round(x * k), top, width: Math.round(l * k), height: haut }).toFile(dest);
  return { src: url.pathToFileURL(dest).href, h: haut / k };
}
const STYLE = `
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:34px 0 4px}
h2 small{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#DDAE95;display:block;margin-bottom:6px}
.sous{color:#96A5A5;max-width:880px;margin:0 0 10px;font-size:15px}
.sous b{color:#EAECEA;font-weight:600}
.rang{align-items:flex-start}
.img{position:relative;display:block}
.vue img{width:auto}
.img.guide::before,.img.guide::after{content:"";position:absolute;top:0;bottom:0;width:0;border-left:1px dashed #DDAE95}
.img.fondu img{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 22px,#000 calc(100% - 36px),transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 22px,#000 calc(100% - 36px),transparent 100%)}
.img.bas img{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 40px),transparent 100%);mask-image:linear-gradient(to bottom,#000 calc(100% - 40px),transparent 100%)}
.vue img{outline:0}
.vue .img{border-radius:4px;outline:1px solid rgba(234,236,234,.14)}
.img.guide::before{left:25px}
.img.guide::after{left:335px}
table{border-collapse:collapse;margin:20px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top;max-width:290px}
td.ou{color:#96A5A5;max-width:300px}
td b{font-weight:600;color:#DDAE95}
`;
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1").replace(/(\d) (points|sur|de large|colonnes|écrans|fois|pour)/g, "$1 $2") + "<");
const nom = (n, titre, texte, classe) => `<div class="nom"><i class="${classe || "lettre"}" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
const vue = (titre, c, large, guide) => `<div class="vue"><small>${titre}</small><span class="img${guide === true ? " guide fondu" : guide ? " " + guide : ""}" style="width:${Math.round(large)}px"><img src="${c.src}" alt="" style="width:${Math.round(large)}px"></span></div>`;
const p = x => String(Math.round(x * 10) / 10).replace(".", ",");
const TR = (a, ...c) => `<tr><td class="ou">${a}</td>${c.map(x => `<td>${x}</td>`).join("")}</tr>`;

const BOITES = [
  ["1-ordinateur", "Partie contre l'ordinateur", "Le repère : le panneau de la partie, le même que celui de la feuille de partie. Il ne change pas."],
  ["6-exercice", "Exercice", "Le panneau de Résoudre avait 12 de marge de chaque côté au lieu de 16."],
  ["4-finale", "Finale", "Même panneau que l'exercice."],
  ["7-ouvertures", "Ouvertures", "Même panneau que l'exercice."],
  ["5-lecon", "Leçon", "La leçon est une fenêtre d'un bord à l'autre de l'écran. Son texte et ses blocs sont rentrés de 12 ; le titre de la fenêtre et l'échiquier gardent leur largeur."]
];
const TOUTES = ["1-ordinateur", "2-membres", "3-correspondance", "4-finale", "5-lecon", "6-exercice", "7-ouvertures", "8-lien"];
const NOMS = { "1-ordinateur": "Partie contre l'ordinateur", "2-membres": "Partie entre membres", "3-correspondance": "Partie par correspondance", "4-finale": "Finale", "5-lecon": "Leçon", "6-exercice": "Exercice", "7-ouvertures": "Ouvertures", "8-lien": "Partie par lien" };

async function planche29() {
  const ecarts = [];
  /* ---- 1. Telephone : verifications ---- */
  for (const f of TOUTES) for (const lang of ["fr", "de"]) {
    const a = scene("lot7-avant", "boite", f, lang, 360), b = scene("lot7-apres", "boite", f, lang, 360);
    if (!b.chaine || b.chaine[0].x !== 25 || b.chaine[0].l !== 310) ecarts.push("bloc " + f + " " + lang + " : " + (b.chaine ? b.chaine[0].x + " et " + b.chaine[0].l : "pas de releve"));
    if (b.page && b.page.large > b.page.fenetre) ecarts.push("deborde " + f + " " + lang);
    if (lire("lot7-apres", "boite", f, lang, 360).debordePage) ecarts.push("page qui depasse " + f + " " + lang);
    /* Sur ordinateur, rien ne bouge. */
    const A = scene("lot7-avant", "boite", f, lang, 1280), B = scene("lot7-apres", "boite", f, lang, 1280), cle = s => JSON.stringify((s.chaine || []).map(c => [c.x, c.l, c.h]));
    if (cle(A) !== cle(B)) ecarts.push("ordinateur " + f + " " + lang);
    if (b.coups && b.coups.avant !== 6) ecarts.push("barre des coups " + f + " " + lang + " : " + b.coups.avant);
    if (a.coups && a.coups.avant !== 7) ecarts.push("barre des coups avant " + f + " " + lang + " : " + a.coups.avant);
  }
  /* ---- 2. Ordinateur : verifications des essais ---- */
  const larg = (d, f, lang) => { const s = scene(d, "colonnes", f, lang, 1280); return s.chaine ? s.chaine[0].l : null; };
  for (const lang of ["fr", "de"]) {
    for (const [d, f, l] of [["lot7-essai-r2", "resoudre-menu", 1080], ["lot7-essai-r4", "resoudre-menu", 1080], ["lot7-essai-c760", "apprendre", 760], ["lot7-essai-c860", "jouer-inviter", 860], ["lot7-essai-c860", "resoudre-motifs", 860], ["lot7-essai-c860", "resoudre-menu", 860]]) {
      if (larg(d, f, lang) !== l) ecarts.push("essai " + d + " " + f + " " + lang + " : " + larg(d, f, lang));
      const s = scene(d, "colonnes", f, lang, 1280); if (s.page && s.page.large > s.page.fenetre) ecarts.push("essai qui deborde " + d + " " + f + " " + lang);
    }
  }
  if (ecarts.length) { console.error("ECARTS : " + ecarts.join(" ; ")); process.exit(1); }

  /* ---- 1. Telephone : la planche ---- */
  let corps = `<h2><small>1. Téléphone, fait</small>Le même bloc, la même largeur</h2><p class="sous">Sur un téléphone de 360 points, le bloc de la feuille de partie va de 25 à 335 : <b>310 de large</b>, dans un cadre de 344. C'est le repère. Les blocs de Résoudre faisaient 318 et ceux de la leçon 334 ; ils font maintenant 310. Les deux traits pointillés sont posés à 25 et à 335 sur chaque image.</p>`;
  let i = 0;
  for (const [f, titre, texte] of BOITES) {
    const a = scene("lot7-avant", "boite", f, "fr", 360), b = scene("lot7-apres", "boite", f, "fr", 360), d = scene("lot7-apres", "boite", f, "de", 360);
    const cadre = s => { const pn = s.chaine.find(c => /panel/.test(c.qui)), y0 = pn.y - 30; return [y0, s.chaine[0].y + s.chaine[0].h + 40 - y0]; };
    corps += `<div class="rang">${nom(++i, titre, texte, f === "1-ordinateur" ? "lettre gris" : "")}` +
      vue("Avant, " + p(a.chaine[0].l) + " de large", await coupe("lot7-avant", "boite", f, "fr", 360, 0, cadre(a)[0], 360, cadre(a)[1]), 360, true) +
      vue("Après, " + p(b.chaine[0].l) + " de large", await coupe("lot7-apres", "boite", f, "fr", 360, 0, cadre(b)[0], 360, cadre(b)[1]), 360, true) +
      vue("Après, en allemand", await coupe("lot7-apres", "boite", f, "de", 360, 0, cadre(d)[0], 360, cadre(d)[1]), 360, true) + `</div>`;
  }
  const haut = (d, f, lang) => { const s = scene(d, "boite", f, lang, 360), c = s.chaine.find(x => /panel|appLayout/.test(x.qui)); return c ? c.h : 0; };
  corps += `<table><tr><th>Le bloc « À toi de jouer. », téléphone de 360</th><th>Avant</th><th>Après</th><th>Hauteur de son panneau, français</th><th>Hauteur de son panneau, allemand</th></tr>` +
    TOUTES.map(f => { const a = scene("lot7-avant", "boite", f, "fr", 360).chaine[0], b = scene("lot7-apres", "boite", f, "fr", 360).chaine[0];
      const h = lang => { const x = haut("lot7-avant", f, lang), y = haut("lot7-apres", f, lang); return Math.abs(x - y) < 0.6 ? "la même" : p(x) + " puis <b>" + p(y) + "</b>"; };
      return TR(NOMS[f], "de " + p(a.x) + " à " + p(a.d) + " : " + p(a.l), a.l === b.l ? "inchangé" : "de " + p(b.x) + " à " + p(b.d) + " : <b>" + p(b.l) + "</b>", h("fr"), h("de")); }).join("") + `</table>`;
  const cp = scene("lot7-avant", "boite", "1-ordinateur", "fr", 360).coups, cq = scene("lot7-apres", "boite", "1-ordinateur", "fr", 360).coups;
  corps += `<p class="note">Sur ordinateur, ces huit écrans n'ont pas bougé d'un point (mesuré, français et allemand). Aucune page ne dépasse de l'écran. En allemand, le panneau de l'exercice gagne 20 de haut : plus bas, sous la courbe du niveau, une étiquette (« Aufgabenwertung im Zeitverlauf ») passe sur deux lignes. Dans le même lot, la barre des coups sous l'échiquier : le premier et le dernier coup étaient à ${cp.avant} du bord, ils sont à ${cq.avant}, comme la marge de la barre (même correction que pour la barre d'onglets). Laissés tels quels, parce que ce sont d'autres objets : le menu, qui glisse depuis le bord droit ; la barre de boutons fixée en bas de l'écran pendant un exercice ; les pages à lire, où le diagramme s'aligne sur le texte à 16 du bord.</p>`;

  /* ---- 2. Ordinateur, question 1 : le menu de Resoudre ---- */
  const L = 640, plein = async (d, f, lang, h) => coupe(d, "colonnes", f, lang, 1280, 0, 0, 1280, h);
  const bas = (d, f, lang) => { const s = scene(d, "colonnes", f, lang, 1280).chaine[0]; return s.y + s.h + 18; };
  const hMenu = Math.max(...["lot7-avant", "lot7-essai-r2", "lot7-essai-r4"].flatMap(d => ["fr", "de"].map(lang => { const s = scene(d, "colonnes", "resoudre-menu", lang, 1280).chaine[0]; return s.y + s.h + 24; })));
  const jm = scene("lot7-avant", "colonnes", "jouer-menu", "fr", 1280).chaine[0], am = scene("lot7-avant", "colonnes", "analyser-menu", "fr", 1280).chaine[0];
  corps += `<h2><small>2. Ordinateur, question 1</small>Le menu de Résoudre</h2><p class="sous">Les menus de Jouer et d'Analyser prennent toute la colonne du site, <b>1080</b>. Celui de Résoudre tient dans <b>760</b>. Images réduites de moitié.</p>`;
  corps += `<div class="rang">${nom("–", "Le repère", "Les menus de Jouer et d'Analyser, 1080 de large, trois cartes de front.", "lettre gris")}` +
    vue("Jouer, " + p(jm.l) + " de large", await plein("lot7-avant", "jouer-menu", "fr", bas("lot7-avant", "jouer-menu", "fr")), L) +
    vue("Analyser, " + p(am.l) + " de large", await plein("lot7-avant", "analyser-menu", "fr", bas("lot7-avant", "analyser-menu", "fr")), L) + `</div>`;
  for (const [n, d, titre, texte] of [["–", "lot7-avant", "Aujourd'hui", "760 de large, deux colonnes, le picto à gauche du texte."],
    ["A", "lot7-essai-r2", "1080, deux colonnes", "Les mêmes cartes, plus larges : les textes tiennent sur moins de lignes, le menu est moins haut."],
    ["B", "lot7-essai-r4", "1080, quatre colonnes", "Huit cartes sur deux rangées, le picto au-dessus du texte comme sur les cartes de Jouer."]]) {
    const s = lang => scene(d, "colonnes", "resoudre-menu", lang, 1280).chaine[0];
    corps += `<div class="rang">${nom(n, titre, texte, n === "–" ? "lettre gris" : "")}` +
      vue("Français, " + p(s("fr").l) + " de large, " + p(s("fr").h) + " de haut", await plein(d, "resoudre-menu", "fr", bas(d, "resoudre-menu", "fr")), L) +
      vue("Allemand, " + p(s("de").h) + " de haut", await plein(d, "resoudre-menu", "de", bas(d, "resoudre-menu", "de")), L) + `</div>`;
  }

  /* ---- 3. Ordinateur, question 2 : la colonne etroite ---- */
  const H2 = Math.max(...["lot7-avant", "lot7-essai-c860"].map(d => { const s = scene(d, "colonnes", "jouer-inviter", "fr", 1280).chaine[1]; return s.y + s.h + 18; }));
  const ap = d => scene(d, "colonnes", "apprendre", "fr", 1280).chaine[0], inv = d => scene(d, "colonnes", "jouer-inviter", "fr", 1280).chaine[0], mo = d => scene(d, "colonnes", "resoudre-motifs", "fr", 1280).chaine[0];
  corps += `<h2><small>3. Ordinateur, question 2</small>La colonne étroite des écrans à lire</h2><p class="sous">Sans échiquier, une liste ou un formulaire ne prend pas les 1080 : la colonne est plus étroite pour rester lisible. Mais elle a deux largeurs : <b>860</b> pour Apprendre, <b>760</b> pour « Contre un ami » et « Par motif ». Images réduites de moitié.</p>`;
  for (const [n, titre, texte, dA, dI] of [["–", "Aujourd'hui", "Apprendre à 860, les deux autres à 760.", "lot7-avant", "lot7-avant"],
    ["A", "760 partout", "Apprendre perd 50 de chaque côté. Les deux autres ne changent pas.", "lot7-essai-c760", "lot7-avant"],
    ["B", "860 partout", "« Contre un ami » et « Par motif » gagnent 50 de chaque côté. Apprendre ne change pas.", "lot7-avant", "lot7-essai-c860"]]) {
    corps += `<div class="rang">${nom(n, titre, texte, n === "–" ? "lettre gris" : "")}` +
      vue("Apprendre, " + p(ap(dA).l) + " de large", await plein(dA, "apprendre", "fr", H2), L, "bas") +
      vue("Contre un ami, " + p(inv(dI).l) + " de large", await plein(dI, "jouer-inviter", "fr", H2), L) + `</div>`;
  }
  const c = (f, lang) => larg("lot7-apres", f, lang || "fr");
  for (const f of ["jouer-menu", "analyser-menu", "analyser-charger", "apprendre", "resoudre-menu", "resoudre-motifs", "jouer-inviter"]) for (const lang of ["fr", "de"]) if (larg("lot7-avant", f, lang) !== larg("lot7-apres", f, lang)) { console.error("ECART ordinateur : " + f + " " + lang); process.exit(1); }
  corps += `<table><tr><th>Largeur de la colonne sur un ordinateur de 1280</th><th>Aujourd'hui</th></tr>` +
    TR("Menu de Jouer, menu d'Analyser, Explorer, Charger une partie", [c("jouer-menu"), c("analyser-menu"), c("explorer"), c("analyser-charger")].map(p).filter((x, k, t) => t.indexOf(x) === k).join(", ")) +
    TR("Apprendre", "<b>" + p(c("apprendre")) + "</b>") +
    TR("Menu de Résoudre", "<b>" + p(c("resoudre-menu")) + "</b>") +
    TR("Par motif, Contre un ami", "<b>" + [c("resoudre-motifs"), c("jouer-inviter")].map(p).filter((x, k, t) => t.indexOf(x) === k).join(", ") + "</b>") + `</table>` +
    `<p class="note">Les propositions A et B des deux questions sont des essais, posés dans le navigateur de mesure : rien n'est codé. En allemand les largeurs sont les mêmes (mesuré). Si le menu de Résoudre reste étroit (question 1), il suit la largeur choisie à la question 2. Pas dans cette planche, parce que ce sont d'autres pages : les pages à lire (880) et le calendrier (420).</p>`;

  await planche("29-cadres-la-meme-largeur", "Les cadres : le même bloc, la même largeur", "Dernier lot de la refonte. Sur téléphone, c'est fait d'après ta remarque : le bloc de la feuille de partie sert de repère. Sur ordinateur, deux questions, <b>A</b> ou <b>B</b> à chaque fois.", ins(corps), path.join(__dirname, "planches"), STYLE);
}

/* Planche 30 : l'ordinateur une fois code (reponses A et B de la planche 29), sur le site construit
   (captures/lot7-apres4), a cote d'avant (captures/lot7-avant). Et le compte de tout ce qui a ete compare. */
async function planche30() {
  const ecarts = [], AV = "lot7-avant", AP = "lot7-apres4";
  const el = (d, f, lang, q) => (lire(d, "resoudre", f, lang, 360).elements || []).find(e => e.el === q && e.sorte !== "bouton") || { r: [] };
  const ch =(d, f, lang, L) => (scene(d, "colonnes", f, lang, L || 1280).chaine || [{}])[0];
  const ATTENDU = { "jouer-menu": 1080, "analyser-menu": 1080, "analyser-charger": 1080, "explorer": 1080, "apprendre": 860, "resoudre-menu": 1080, "resoudre-motifs": 860, "jouer-inviter": 860 };
  for (const lang of ["fr", "de"]) {
    for (const [f, l] of Object.entries(ATTENDU)) { const c = ch(AP, f, lang); if (c.l !== l || Math.abs(c.x - (1280 - l) / 2) > 0.5) ecarts.push(f + " " + lang + " : " + c.x + " et " + c.l);
      const s = scene(AP, "colonnes", f, lang, 1280); if (!s.page || s.page.large > s.page.fenetre) ecarts.push("deborde " + f + " " + lang);
      /* Sur telephone, ces ecrans gardent toute la largeur. */
      const t = ch(AP, f, lang, 360), u = f === "explorer" ? t : ch(AV, f, lang, 360); if (t.x !== 8 || t.l !== 344 || u.l !== t.l) ecarts.push("telephone " + f + " " + lang + " : " + t.x + " et " + t.l); }
    for (const f of ["jouer-menu", "analyser-menu", "analyser-charger", "apprendre"]) if (JSON.stringify([ch(AV, f, lang).x, ch(AV, f, lang).l, ch(AV, f, lang).h]) !== JSON.stringify([ch(AP, f, lang).x, ch(AP, f, lang).l, ch(AP, f, lang).h])) ecarts.push("a bouge : " + f + " " + lang);
    for (const f of TOUTES) { const b = scene(AP, "boite", f, lang, 360), A = scene(AV, "boite", f, lang, 1280), B = scene(AP, "boite", f, lang, 1280), cle = s => JSON.stringify((s.chaine || []).map(c => [c.x, c.l, c.h]));
      if (!b.chaine || b.chaine[0].x !== 25 || b.chaine[0].l !== 310) ecarts.push("bloc " + f + " " + lang);
      /* La partie par lien, avant qu'elle commence, est un ecran sans echiquier : sa colonne passe de 760 a 860 (reponse B), a la meme hauteur. */
      const lien = () => { const pa = (A.chaine || [])[1] || {}, pb = (B.chaine || [])[1] || {}; return pa.l === 760 && pb.l === 860 && pb.x === 210 && pa.h === pb.h; };
      if (f === "8-lien" ? !lien() : cle(A) !== cle(B)) ecarts.push("ordinateur, bloc " + f + " " + lang);
      if (b.coups && b.coups.avant !== 6) ecarts.push("barre des coups " + f + " " + lang); }
    /* Telephone : ce qui doit tenir comme avant dans un bloc qui a perdu 8 de large. */
    if (el(AV, "duel", lang, "#duelBandeau").r[3] !== el(AP, "duel", lang, "#duelBandeau").r[3]) ecarts.push("bandeau du duel " + lang + " : " + el(AP, "duel", lang, "#duelBandeau").r[3]);
    for (const f of ["exercice", "exercice-du-jour", "duel"]) if (el(AV, f, lang, "#exQuest").r[3] !== el(AP, f, lang, "#exQuest").r[3]) ecarts.push("enonce " + f + " " + lang);
  }
  /* Et le petit titre qui passe sur deux lignes : la planche le montre tel qu'il est. */
  const TITRE = "#solveDailySidebar div.eyebrow", ta = el(AV, "exercice-du-jour-reussi", "fr", TITRE).r, tb = el(AP, "exercice-du-jour-reussi", "fr", TITRE).r;
  if (ta[3] !== 24 || tb[3] !== 44) ecarts.push("petit titre du calendrier : " + ta[3] + " puis " + tb[3]);
  /* Son « i » : avant sur la ligne du titre, a droite ; apres sur la deuxieme ligne, mais derriere le dernier mot (pas seul au bord gauche). */
  const BI = "#solveDailySidebar button.info-tip", bi = d => ((lire(d, "resoudre", "exercice-du-jour-reussi", "fr", 360).elements || []).find(e => e.el === BI) || { r: [] }).r;
  const largeTitre = bi(AV)[0] + bi(AV)[2] - ta[0];
  if (!(bi(AP)[1] > tb[1] + 10 && bi(AP)[0] > tb[0] + 40)) ecarts.push("le « i » du calendrier n'est pas derriere le dernier mot : " + bi(AP).join(","));
  /* Les dix langues : le site du lot (lot7-apres4, lot7-langues4) a cote du meme site ou le bloc de
     Resoudre a ete remis a 318 par une feuille d'essai (lot7-langues-comme-avant). En francais et
     en allemand, cet essai doit rendre les mesures du vrai site d'avant. */
  const LG = { fr: "français", en: "anglais", es: "espagnol", pt: "portugais", de: "allemand", ru: "russe", it: "italien", tr: "turc", pl: "polonais", id: "indonésien" };
  const CA = "lot7-langues-comme-avant", apres = lang => lang === "fr" || lang === "de" ? AP : "lot7-langues4";
  const TITRE2 = "#solvePuzzlesSidebar div.eyebrow";
  const range = (f, q, seuil) => { const neuf = [], deja = [];
    for (const lang of Object.keys(LG)) { const a = el(CA, f, lang, q).r[3], b = el(apres(lang), f, lang, q).r[3];
      if (a == null || b == null) ecarts.push("pas de releve : " + f + " " + lang + " " + q);
      if ((lang === "fr" || lang === "de") && a !== el(AV, f, lang, q).r[3]) ecarts.push("l'essai ne rend pas le site d'avant : " + f + " " + lang + " " + q);
      if (a > seuil) deja.push(LG[lang]); else if (b > seuil) neuf.push(LG[lang]); else if (b !== a) ecarts.push("hauteur : " + f + " " + lang + " " + q); }
    return { neuf, deja }; };
  const cal = range("exercice-du-jour-reussi", TITRE, 30), niv = range("exercice-rate", TITRE2, 30), ban = range("duel", "#duelBandeau", 80), eno = range("duel", "#exQuest", 30);
  if (ban.neuf.length || eno.neuf.length) ecarts.push("bandeau ou enonce sur une ligne de plus : " + ban.neuf.concat(eno.neuf).join(", "));
  const en = l => l.map(x => "en " + x).join(", ").replace(/, ([^,]+)$/, " et $1");
  const AUTRES = "Deux petits titres, eux, ne tiennent plus sur une ligne avec leur « i » : celui du calendrier (« Calendrier des exercices du jour ») " + en(cal.neuf) + ", celui de la courbe du niveau " + en(niv.neuf) + " (« Aufgabenwertung im Zeitverlauf »)." +
    " Ils étaient déjà sur deux lignes " + en(cal.deja) + " pour le premier, " + en(niv.deja) + " pour le second. Dans les autres langues, rien ne change.";
  const COLLE = "Avec son « i », ce titre fait " + p(largeTitre) + " de large : il tenait dans 318, pas dans 310. Le « i » tombait alors seul sur une deuxième ligne. Je l'ai collé à son dernier mot, pour tous les petits titres du site : tant que tout tient sur une ligne rien ne bouge, sinon le dernier mot passe à la ligne avec lui.";
  if (ecarts.length) { console.error("ECARTS : " + ecarts.join(" ; ")); process.exit(1); }

  const L = 640, plein = async (d, f, lang, h) => coupe(d, "colonnes", f, lang, 1280, 0, 0, 1280, h);
  const bas = (d, f, lang, n) => { const s = scene(d, "colonnes", f, lang, 1280).chaine[n || 0]; return s.y + s.h + 18; };
  let corps = `<h2><small>1. Ordinateur, ta réponse A</small>Le menu de Résoudre prend les 1080</h2><p class="sous">Comme les menus de Jouer et d'Analyser. Les huit cartes restent sur deux colonnes, le picto à gauche. Images réduites de moitié.</p>`;
  for (const [lang, nomLang] of [["fr", "Français"], ["de", "Allemand"]]) {
    const a = ch(AV, "resoudre-menu", lang), b = ch(AP, "resoudre-menu", lang);
    corps += `<div class="rang">${nom(lang === "fr" ? 1 : 2, nomLang, "De " + p(a.l) + " à " + p(b.l) + " de large, de " + p(a.h) + " à " + p(b.h) + " de haut.")}` +
      vue("Avant, " + p(a.l) + " de large", await plein(AV, "resoudre-menu", lang, bas(AV, "resoudre-menu", lang)), L) +
      vue("Après, " + p(b.l) + " de large", await plein(AP, "resoudre-menu", lang, bas(AP, "resoudre-menu", lang)), L) + `</div>`;
  }
  corps += `<h2><small>2. Ordinateur, ta réponse B</small>La colonne étroite : 860 partout</h2><p class="sous">« Contre un ami » et « Par motif » prennent la largeur d'Apprendre, qui ne bouge pas. Images réduites de moitié.</p>`;
  let i = 2;
  for (const [f, titre, n, plus] of [["jouer-inviter", "Contre un ami", 1, ""], ["resoudre-motifs", "Par motif", 0, " Toujours trois colonnes : ce sont les tuiles qui s'élargissent."]]) {
    const a = ch(AV, f, "fr"), b = ch(AP, f, "fr"), h = Math.max(bas(AV, f, "fr", n), bas(AP, f, "fr", n));
    corps += `<div class="rang">${nom(++i, titre, "De " + p(a.l) + " à " + p(b.l) + " de large." + plus)}` +
      vue("Avant, " + p(a.l) + " de large", await plein(AV, f, "fr", h), L) + vue("Après, " + p(b.l) + " de large", await plein(AP, f, "fr", h), L) + `</div>`;
  }
  { const a = ch(AV, "apprendre", "fr"), b = ch(AP, "apprendre", "fr"), h = bas(AP, "jouer-inviter", "fr", 1);
    corps += `<div class="rang">${nom("–", "Apprendre", "Le repère : " + p(b.l) + " de large, avant comme après.", "lettre gris")}` +
      vue("Avant, " + p(a.l) + " de large", await plein(AV, "apprendre", "fr", h), L, "bas") + vue("Après, " + p(b.l) + " de large", await plein(AP, "apprendre", "fr", h), L, "bas") + `</div>`; }

  /* Telephone de 360 : le bloc de Resoudre a perdu 8 de large, un petit titre passe sur deux lignes. */
  { const f = "exercice-du-jour-reussi", c = (d, r) => coupe(d, "resoudre", f, "fr", 360, 0, r[1] - 60, 360, 200);
    corps += `<h2><small>3. Téléphone de 360, à savoir</small>Un petit titre passe sur deux lignes</h2><p class="sous">Dans Résoudre, le bloc a perdu 8 de large (310 au lieu de 318). L'énoncé de l'exercice et le bandeau du duel tiennent sur une ligne comme avant : je les ai retouchés. ${AUTRES} À partir de 375 de large (un iPhone), tout tient comme avant.</p><p class="sous">${COLLE}</p>` +
      `<div class="rang">${nom(5, "Exercice du jour", "Le petit titre du calendrier, sous l'exercice, et son « i ».")}` + vue("Avant, sur une ligne", await c(AV, ta), 360, true) + vue("Après, sur deux lignes", await c(AP, tb), 360, true) + `</div>`; }

  /* Le tableau des colonnes, et ce qui a ete compare. */
  const col = f => { const a = ch(AV, f, "fr").l, b = ch(AP, f, "fr").l; return [a == null ? p(b) : p(a), a == null || a === b ? "inchangé" : "<b>" + p(b) + "</b>"]; };
  corps += `<table><tr><th>Largeur de la colonne, ordinateur de 1280</th><th>Avant</th><th>Après</th></tr>` +
    [["Menu de Jouer", "jouer-menu"], ["Menu d'Analyser", "analyser-menu"], ["Explorer", "explorer"], ["Charger une partie", "analyser-charger"], ["Menu de Résoudre", "resoudre-menu"], ["Apprendre", "apprendre"], ["Contre un ami", "jouer-inviter"], ["Par motif", "resoudre-motifs"]].map(([t, f]) => TR(t, ...col(f))).join("") + `</table>`;
  const COMPTE = JSON.parse(fs.readFileSync(path.join(__dirname, "compare.json"), "utf8"));
  corps += `<table><tr><th>Tout le site, avant et après ce lot</th><th>Téléphone de 360</th><th>Ordinateur de 1280</th></tr>` +
    TR("Écrans comparés, français et allemand", COMPTE[360].ecrans, COMPTE[1280].ecrans) +
    TR("Écrans où un cadre ou un bloc a changé de place ou de largeur", COMPTE[360].changent + " : " + COMPTE[360].lesquels, COMPTE[1280].changent + " : " + COMPTE[1280].lesquels) +
    TR("Pages qui dépassent de l'écran", COMPTE[360].debordent, COMPTE[1280].debordent) + `</table>` +
    `<p class="note">${COMPTE.note}</p>`;
  await planche("30-cadres-ordinateur", "Les cadres, sur ordinateur : tes deux réponses", "Le site construit, à côté d'avant. Le téléphone est sur la planche 29 ; ses mesures sont refaites ici sur le site final.", ins(corps), path.join(__dirname, "planches"), STYLE);
}
/* Planche 31 : le bord gauche du contenu et celui de la barre d'onglets, sur ordinateur.
   Aujourd'hui (captures/lot7-alignement-avant), proposition A (lot7-alignement-A, essai-A.css),
   proposition B (lot7-alignement-B, essai-B.css). Scenes : scenes-alignement.js. */
async function planche31() {
  const ecarts = [], AV = "lot7-alignement-avant", LARGEURS = [1024, 1280, 1440];
  const noms = fs.readdirSync(path.join(CAP(AV), "alignement")).filter(f => /_fr_1280[.]json$/.test(f)).map(f => f.replace(/_fr_1280[.]json$/, "")).sort();
  const sc = (d, f, L) => scene(d, "alignement", f, "fr", L || 1280);
  /* Le contenu sans le pied de page (lui va d'un bord a l'autre de la colonne du site). */
  const contenu = (d, f, L) => { const b = (sc(d, f, L).blocs || []).filter(x => !/^footer/.test(x[0])); if (!b.length) return [null, null, null];
    const g = Math.min(...b.map(x => x[1])), dr = Math.max(...b.map(x => x[2])); return [g, dr, Math.round((dr - g) * 10) / 10]; };
  const barre = (d, f, L) => sc(d, f, L).barre || [];
  const PAGES = noms.filter(f => /^[pd]/.test(f)), ETROITS = ["a02-apprendre", "a06-contre-un-ami", "a07-par-motif"], LARGES = ["a01-jouer", "a03-resoudre", "a04-analyser", "a05-explorer", "a10-preferences", "a11-partie"];
  /* Aujourd'hui, a 1280 : la barre de 100 a 1180 partout, et quatre largeurs de contenu. */
  for (const f of noms) { const b = barre(AV, f); if (b[0] !== 100 || b[1] !== 1180) ecarts.push("barre " + f + " : " + b.join(",")); }
  for (const f of PAGES) { const c = contenu(AV, f); if (c[0] !== 200 || c[1] !== 1080) ecarts.push("page " + f + " : " + c.join(",")); }
  for (const f of ETROITS) { const c = contenu(AV, f); if (c[0] !== 210 || c[1] !== 1070) ecarts.push("etroit " + f + " : " + c.join(",")); }
  for (const f of LARGES) { const c = contenu(AV, f); if (c[0] !== 100 || c[1] !== 1180) ecarts.push("large " + f + " : " + c.join(",")); }
  /* Les deux propositions : le bord gauche du contenu est celui de la barre, a 1024, 1280 et 1440 ;
     aucune page ne depasse ; sur telephone rien ne bouge. */
  for (const d of ["lot7-alignement-A", "lot7-alignement-B"]) for (const f of noms) {
    for (const L of LARGEURS) { const b = barre(d, f, L), c = contenu(d, f, L), s = sc(d, f, L);
      if (c[0] == null || Math.abs(c[0] - b[0]) > 0.5) ecarts.push(d + " " + f + " " + L + " : contenu a " + c[0] + ", barre a " + b[0]);
      if (c[1] > b[1] + 0.5) ecarts.push(d + " " + f + " " + L + " : le contenu depasse la barre a droite");
      if (JSON.stringify(b) !== JSON.stringify(barre(AV, f, L))) ecarts.push(d + " " + f + " " + L + " : la barre a bouge");
      if (!s.page || s.page.large > s.page.fenetre) ecarts.push(d + " " + f + " " + L + " : la page depasse"); }
    if (JSON.stringify(sc(d, f, 360).blocs) !== JSON.stringify(sc(AV, f, 360).blocs)) ecarts.push(d + " " + f + " : le telephone a bouge");
  }
  const lA = f => contenu("lot7-alignement-A", f)[2], lB = f => contenu("lot7-alignement-B", f)[2];
  for (const f of [...PAGES, ...ETROITS]) { if (lA(f) !== 860) ecarts.push("A, largeur " + f + " : " + lA(f)); if (lB(f) !== 1080) ecarts.push("B, largeur " + f + " : " + lB(f)); }
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.slice(0, 30).join(" ; ")); process.exit(1); }

  const L = 540, K = L / 1280, HAUT = 700;
  const STYLE31 = STYLE + `.img.barre::before{left:${Math.round(100 * K * 10) / 10}px}.img.barre::after{left:${Math.round(1180 * K * 10) / 10}px}
.img.guide::before,.img.guide::after{z-index:1}.rang.trois .vue{flex:none}`;
  const img = async (d, f, h) => coupe(d, "alignement", f, "fr", 1280, 0, 0, 1280, h || HAUT);
  const rang = async (n, f, titre, texte, h) => `<div class="rang trois">${nom(n, titre, texte)}` +
    vue("Aujourd'hui", await img(AV, f, h), L, "guide barre bas") + vue("A, calé à gauche", await img("lot7-alignement-A", f, h), L, "guide barre bas") + vue("B, toute la largeur", await img("lot7-alignement-B", f, h), L, "guide barre bas") + `</div>`;
  const c = (f, d) => contenu(d || AV, f);
  let corps = `<h2><small>1. Ce que j'ai mesuré, ordinateur de 1280</small>La barre fait 1080, le contenu a quatre largeurs</h2>
<p class="sous">La barre d'onglets va de 100 à 1180 sur tous les écrans. Le contenu, lui, ne part pas toujours du même bord. Mesuré sur ${noms.length} écrans : les cinq onglets, six écrans de l'appli et ${PAGES.length} pages à lire (seize sortes en français, quatre en allemand). Même constat à 1024 et à 1440 de large. Sur téléphone, il n'y a pas d'écart.</p>
<table><tr><th>Écrans</th><th>Le contenu va de</th><th>Largeur</th><th>Écart avec le bord gauche de la barre</th></tr>` +
    TR("Jouer, Résoudre, Analyser, Explorer, Préférences, une partie", "100 à 1180", "1080", "0") +
    TR("Apprendre, Contre un ami, Par motif", p(c("a02-apprendre")[0]) + " à " + p(c("a02-apprendre")[1]), p(c("a02-apprendre")[2]), "<b>" + p(c("a02-apprendre")[0] - 100) + "</b>") +
    TR("Les " + PAGES.length + " pages à lire : ouvertures, familles, motifs, règles, enseignants, lexique, finales, pièges, page introuvable", p(c("p01-ouvertures")[0]) + " à " + p(c("p01-ouvertures")[1]), p(c("p01-ouvertures")[2]), "<b>" + p(c("p01-ouvertures")[0] - 100) + "</b>") +
    TR("Calendrier", p(c("a09-calendrier")[0]) + " à " + p(c("a09-calendrier")[1]), p(c("a09-calendrier")[2]), "<b>" + p(c("a09-calendrier")[0] - 100) + "</b>") + `</table>
<h2><small>2. Deux façons d'aligner</small>A, calé à gauche. B, toute la largeur de la barre.</h2>
<p class="sous"><b>A</b> : le contenu étroit garde une colonne étroite (une seule largeur, 860) et part du bord gauche de la barre. Il reste un vide à droite. <b>B</b> : le contenu prend partout la largeur de la barre, 1080. Les cartes et les listes remplissent la largeur ; les textes gardent leurs lignes courtes (66 caractères au plus, c'est déjà la règle des pages à lire). Les traits pointillés marquent les deux bords de la barre. Images réduites.</p>`;
  corps += await rang(1, "a02-apprendre", "Onglet Apprendre", "Aujourd'hui 860 au milieu.");
  corps += await rang(2, "a06-contre-un-ami", "Contre un ami", "Aujourd'hui 860 au milieu.");
  corps += await rang(3, "a07-par-motif", "Par motif", "Aujourd'hui 860 au milieu.");
  corps += await rang(4, "p01-ouvertures", "Page « Ouvertures »", "Une liste de cartes. Aujourd'hui 880 au milieu.", 900);
  corps += await rang(5, "p02-ouverture", "Page d'une ouverture", "Un échiquier, un texte, un tableau.", 900);
  corps += await rang(6, "p07-regle", "Page d'une règle", "Un texte long.", 900);
  corps += await rang(7, "p10-lexique", "Page « Lexique »", "Une liste.", 900);
  corps += await rang(8, "a09-calendrier", "Calendrier", "Une grille de sept jours, 420 de large. Dans les deux cas elle part du bord gauche.", 620);
  corps += `<h2><small>3. Ce qui ne bouge pas</small>Les quatre autres onglets sont déjà alignés</h2><p class="sous">Jouer, Résoudre, Analyser et Explorer prennent déjà les 1080 de la barre. Rien ne change sur téléphone, ni dans une partie.</p><div class="rang">` +
    (await Promise.all([["a01-jouer", "Jouer"], ["a03-resoudre", "Résoudre"], ["a04-analyser", "Analyser"], ["a05-explorer", "Explorer"]].map(async ([f, t]) => vue(t, await img(AV, f, 620), 340, "bas")))).join("") + `</div>
<table><tr><th>Après, ordinateur de 1280</th><th>A, calé à gauche</th><th>B, toute la largeur</th></tr>` +
    TR("Apprendre, Contre un ami, Par motif", "100 à 960, 860 de large", "100 à 1180, 1080 de large") +
    TR("Les " + PAGES.length + " pages à lire", "100 à 960, 860 de large (880 aujourd'hui)", "100 à 1180, 1080 de large") +
    TR("Calendrier", "100 à 520", "100 à 520") +
    TR("Écart avec le bord gauche de la barre, sur les " + noms.length + " écrans, à 1024, 1280 et 1440", "0", "0") +
    TR("Pages qui dépassent de l'écran", "0", "0") + TR("Téléphone de 360", "rien ne bouge", "rien ne bouge") + `</table>
<p class="note">Je n'ai pas proposé de rétrécir la barre aux bords du contenu : elle changerait de largeur d'un onglet à l'autre et entre l'appli et les pages à lire, alors qu'elle doit rester au même endroit partout (lot 5).</p>`;
  await planche("31-le-bord-gauche", "Le bord gauche : la barre et le contenu", "Sur ordinateur, le contenu ne part pas toujours du bord de la barre d'onglets. Deux façons de l'aligner, sur le site construit, sans rien coder encore.", ins(corps), path.join(__dirname, "planches"), STYLE31);
}
/* Planche 32 : le bord gauche sur le site construit (choix B de la planche 31, « toute la largeur »).
   Avant : captures/lot7-alignement-avant (site de db8f23c25) ; l'arene d'un tournoi et l'avertissement de
   stockage, ajoutes ensuite : lot7-alignement-avant2 (site final + comme-avant-arene.css).
   Apres : lot7-alignement-apres. L'essai montre sur la planche 31 : lot7-alignement-B.
   Tout le site : compare-suite.json (compare.js --suite). Dix langues : lot7-apres5 et lot7-langues5. */
async function planche32() {
  const ecarts = [], AV = "lot7-alignement-avant", AV2 = "lot7-alignement-avant2", AP = "lot7-alignement-apres", ESSAI = "lot7-alignement-B", LARGEURS = [1024, 1280, 1440];
  const liste = d => fs.readdirSync(path.join(CAP(d), "alignement")).filter(f => /_fr_1280[.]json$/.test(f)).map(f => f.replace(/_fr_1280[.]json$/, "")).sort();
  const NEUFS = ["a12-tournoi", "a13-avertissement"], noms = liste(AP), anciens = liste(AV);
  if (noms.join() !== [...anciens, ...NEUFS].sort().join()) ecarts.push("scenes : " + noms.length + " apres, " + anciens.length + " avant");
  const sc = (d, f, L) => scene(d, "alignement", f, "fr", L || 1280);
  const contenu = (d, f, L) => { const b = (sc(d, f, L).blocs || []).filter(x => !/^footer/.test(x[0])); if (!b.length) return [null, null, null];
    const g = Math.min(...b.map(x => x[1])), dr = Math.max(...b.map(x => x[2])); return [g, dr, Math.round((dr - g) * 10) / 10]; };
  const barre = (d, f, L) => sc(d, f, L).barre || [];
  const avantDe = f => NEUFS.includes(f) ? AV2 : AV;
  /* Les memes blocs : memes noms, memes bords gauche et droit ; la hauteur a 2 points pres (le banc mesure
     parfois une page a lire avant que ses polices soient chargees, son entete fait alors 1 point de plus). */
  const memesBlocs = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1] && x[2] === b[i][2] && Math.abs(x[3] - b[i][3]) <= 2);
  const PAGES = noms.filter(f => /^[pd]/.test(f)), ETROITS = ["a02-apprendre", "a06-contre-un-ami", "a07-par-motif"];
  const PETITS = { "a09-calendrier": 420, "a12-tournoi": 560, "a13-avertissement": 640 };
  /* Le site construit : le bord gauche du contenu est celui de la barre, a 1024, 1280 et 1440 ; rien ne
     depasse ; la barre n'a pas bouge ; les blocs sont ceux de l'essai montre sur la planche 31 ; le telephone
     est comme avant. */
  for (const f of noms) {
    for (const L of LARGEURS) { const b = barre(AP, f, L), c = contenu(AP, f, L), s = sc(AP, f, L);
      if (c[0] == null || Math.abs(c[0] - b[0]) > 0.5) ecarts.push(f + " " + L + " : contenu a " + c[0] + ", barre a " + b[0]);
      if (c[1] > b[1] + 0.5) ecarts.push(f + " " + L + " : le contenu depasse la barre a droite");
      if (JSON.stringify(b) !== JSON.stringify(barre(avantDe(f), f, L))) ecarts.push(f + " " + L + " : la barre a bouge");
      if (!s.page || s.page.large > s.page.fenetre) ecarts.push(f + " " + L + " : la page depasse");
      if (!NEUFS.includes(f) && !memesBlocs(s.blocs, sc(ESSAI, f, L).blocs)) ecarts.push(f + " " + L + " : pas comme l'essai de la planche 31"); }
    if (JSON.stringify(sc(AP, f, 360).blocs) !== JSON.stringify(sc(avantDe(f), f, 360).blocs)) ecarts.push(f + " : le telephone a bouge");
    const p360 = sc(AP, f, 360).page; if (!p360 || p360.large > p360.fenetre) ecarts.push(f + " : la page depasse sur telephone");
  }
  /* La tablette (768) : huit ecrans, dont les trois blocs etroits. */
  const TAB = "lot7-alignement-768", tablette = fs.readdirSync(path.join(CAP(TAB), "alignement")).filter(f => /_fr_768[.]json$/.test(f)).map(f => f.replace(/_fr_768[.]json$/, ""));
  for (const f of tablette) { const b = barre(TAB, f, 768), c = contenu(TAB, f, 768), s = sc(TAB, f, 768);
    if (c[0] == null || Math.abs(c[0] - b[0]) > 0.5 || c[1] > b[1] + 0.5 || !s.page || s.page.large > s.page.fenetre) ecarts.push("tablette " + f + " : contenu " + c.join(",") + ", barre " + b.join(",")); }
  if (tablette.length !== 8) ecarts.push("tablette : " + tablette.length + " ecrans");
  const large = f => contenu(AP, f)[2];
  for (const f of noms) { const veut = PETITS[f] || 1080; if (large(f) !== veut) ecarts.push("largeur " + f + " : " + large(f) + " au lieu de " + veut); }
  for (const f of NEUFS) { const a = contenu(AV2, f), b = barre(AV2, f); if (Math.abs((a[0] - b[0]) - (b[1] - a[1])) > 1 || a[0] - b[0] < 50) ecarts.push("avant, " + f + " n'est pas centre : " + a.join(",")); }
  /* Tout le site (francais et allemand, 360 et 1280), du premier commit du lot au site final. */
  const CMP = JSON.parse(fs.readFileSync(path.join(__dirname, "compare-suite.json"), "utf8"));
  if (CMP[360].changent !== 0) ecarts.push("telephone : " + CMP[360].changent + " ecrans changent (" + CMP[360].lesquels + ")");
  if (CMP[360].debordent || CMP[1280].debordent) ecarts.push("des pages depassent");
  /* Les dix langues : la largeur des ecrans sans echiquier sur ordinateur, et le bloc sur telephone. */
  const LANGUES = ["fr", "en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"], COL = ["jouer-menu", "analyser-menu", "analyser-charger", "explorer", "apprendre", "resoudre-menu", "resoudre-motifs", "jouer-inviter"];
  let colOK = 0, blocOK = 0;
  for (const l of LANGUES) { const d = l === "fr" || l === "de" ? "lot7-apres5" : "lot7-langues5";
    for (const f of COL) { const s = scene(d, "colonnes", f, l, 1280); if (s.chaine && s.chaine[0].l === 1080 && s.chaine[0].x === 100) colOK++; else ecarts.push(l + " colonne " + f + " : " + (s.chaine ? s.chaine[0].x + " et " + s.chaine[0].l : "pas de releve")); }
    for (const f of TOUTES) { const s = scene(d, "boite", f, l, 360); if (s.chaine && s.chaine[0].x === 25 && s.chaine[0].l === 310) blocOK++; else ecarts.push(l + " bloc " + f + " : " + (s.chaine ? s.chaine[0].x + " et " + s.chaine[0].l : "pas de releve")); } }
  const POIDS = fs.statSync(path.join(RACINE, "src", "site", "de", "index.html")).size;
  if (POIDS >= 500000) ecarts.push("page allemande : " + POIDS);
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.slice(0, 30).join(" ; ")); process.exit(1); }

  const L = 640, K = L / 1280, HAUT = 700;
  const STYLE32 = STYLE + `.img.barre::before{left:${Math.round(100 * K * 10) / 10 - 1}px}.img.barre::after{left:${Math.round(1180 * K * 10) / 10}px}
.img.petit::before{left:${Math.round(100 * 340 / 1280 * 10) / 10 - 1}px}.img.petit::after{left:${Math.round(1180 * 340 / 1280 * 10) / 10}px}
.img.guide::before,.img.guide::after{z-index:1}.rang.deux .vue{flex:none}`;
  const img = async (d, f, h, y) => coupe(d, "alignement", f, "fr", 1280, 0, y || 0, 1280, h || HAUT);
  const rang = async (n, f, titre, texte, h, y) => `<div class="rang deux">${nom(n, titre, texte)}` +
    vue("Avant", await img(avantDe(f), f, h, y), L, "guide barre bas") + vue("Après", await img(AP, f, h, y), L, "guide barre bas") + `</div>`;
  const de = (d, f) => { const c = contenu(d, f); return p(c[0]) + " à " + p(c[1]); };
  const petits = async l => `<div class="rang">` + (await Promise.all(l.map(async ([f, t]) => vue(t, await img(AP, f, 660), 340, "guide petit bas")))).join("") + `</div>`;
  const haut13 = (sc(AP, "a13-avertissement").blocs || [[0, 0, 0, 300]])[0][3], y13 = Math.max(0, Math.round(haut13) - 250);
  let corps = `<h2><small>1. Ce que tu as choisi sur la planche 31</small>B, toute la largeur : c'est codé</h2>
<p class="sous">Sur ordinateur, le contenu prend partout la largeur de la barre d'onglets et part du même bord qu'elle : dans l'appli comme dans les pages à lire. La colonne étroite du milieu (860 dans l'appli, 880 dans les pages à lire) n'existe plus. Les textes gardent leurs lignes courtes. Mesuré sur le site construit, ${noms.length} écrans, à 1024, 1280 et 1440 de large : l'écart entre le bord gauche du contenu et celui de la barre est de <b>0</b> partout. Les traits pointillés marquent les deux bords de la barre. Images réduites, ordinateur de 1280.</p>`;
  corps += await rang(1, "a02-apprendre", "Onglet Apprendre", "De " + de(AV, "a02-apprendre") + ", puis de " + de(AP, "a02-apprendre") + ".");
  corps += await rang(2, "a06-contre-un-ami", "Contre un ami", "De " + de(AV, "a06-contre-un-ami") + ", puis de " + de(AP, "a06-contre-un-ami") + ".");
  corps += await rang(3, "a07-par-motif", "Par motif", "Toujours trois colonnes : neuf motifs, trois mats.");
  corps += await rang(4, "p01-ouvertures", "Page « Ouvertures »", "De " + de(AV, "p01-ouvertures") + ", puis de " + de(AP, "p01-ouvertures") + ". Quatre cartes de front au lieu de trois.", 900);
  corps += await rang(5, "p02-ouverture", "Page d'une ouverture", "Le fil d'Ariane et le titre partent du bord de la barre.", 900);
  corps += await rang(6, "p07-regle", "Page d'une règle", "Le texte garde ses lignes courtes, il part du bord de la barre.", 900);
  corps += await rang(7, "p10-lexique", "Page « Lexique »", "Une liste.", 900);
  corps += `<h2><small>2. Trois blocs plus étroits que la page</small>Ils partent du bord gauche, ils ne sont plus au milieu</h2>
<p class="sous">Le calendrier, vu sur la planche 31. J'ai appliqué la même règle à deux blocs que la planche 31 ne montrait pas : <b>l'arène d'un tournoi</b> (560 de large) et <b>l'avertissement « ce navigateur ne garde pas ta progression »</b> (640 de large). Dis-moi si tu préfères autre chose pour ces deux-là.</p>`;
  corps += await rang(8, "a09-calendrier", "Calendrier", "420 de large. De " + de(AV, "a09-calendrier") + ", puis de " + de(AP, "a09-calendrier") + ".", 620);
  corps += await rang(9, "a12-tournoi", "Tournoi, avant l'heure", "560 de large. De " + de(AV2, "a12-tournoi") + ", puis de " + de(AP, "a12-tournoi") + ".", 620);
  corps += await rang(10, "a13-avertissement", "Avertissement de stockage", "640 de large, sous le contenu. De " + de(AV2, "a13-avertissement") + ", puis de " + de(AP, "a13-avertissement") + ".", 360, y13);
  corps += `<h2><small>3. Les autres pages à lire, après</small>Toutes partent du bord de la barre</h2><p class="sous">Les ${PAGES.length} pages mesurées (seize sortes en français, quatre en allemand) vont de 100 à 1180.</p>` +
    await petits([["p03-famille", "Une famille d'ouvertures"], ["p05-motif", "Un motif"], ["p08-enseignants", "Pour les enseignants"], ["p09-compte", "Ton compte"]]) +
    await petits([["p11-terme", "Un terme du lexique"], ["p13-finale", "Une finale"], ["p15-piege", "Un piège"], ["d02-ouverture", "Allemand, une ouverture"]]);
  corps += `<h2><small>4. Ce qui ne bouge pas</small>Les quatre autres onglets</h2><p class="sous">Jouer, Résoudre, Analyser et Explorer prenaient déjà les 1080 de la barre. Une partie en cours et le téléphone ne changent pas non plus.</p>` +
    await petits([["a01-jouer", "Jouer"], ["a03-resoudre", "Résoudre"], ["a04-analyser", "Analyser"], ["a05-explorer", "Explorer"]]) + `
<table><tr><th>Vérifié sur le site construit</th><th>Résultat</th></tr>` +
    TR("Écart entre le bord gauche du contenu et celui de la barre, " + noms.length + " écrans, à 1024, 1280 et 1440", "<b>0</b> partout") +
    TR("Le même écart sur tablette (768), " + tablette.length + " écrans dont le calendrier, l'arène et l'avertissement", "<b>0</b>") +
    TR("Largeur du contenu à 1280", "1080 sur " + noms.filter(f => !PETITS[f]).length + " écrans ; calendrier 420, arène 560, avertissement 640, au bord gauche") +
    TR("Les mêmes écrans que l'essai de la planche 31", "oui, bloc pour bloc, sur les " + anciens.length + " écrans de la planche 31") +
    TR("Tout le site, français et allemand, ordinateur : " + CMP[1280].ecrans + " écrans", CMP[1280].changent + " écrans changent : " + CMP[1280].lesquels) +
    TR("Tout le site, français et allemand, téléphone : " + CMP[360].ecrans + " écrans", "rien ne bouge") +
    TR("Pages qui dépassent de l'écran", "0") +
    TR("Dix langues, ordinateur : les huit écrans sans échiquier", colOK + " sur " + LANGUES.length * COL.length + " de 100 à 1180") +
    TR("Dix langues, téléphone : le bloc « À toi de jouer. »", blocOK + " sur " + LANGUES.length * TOUTES.length + " de 25 à 335") +
    TR("Poids de la page allemande", String(POIDS).replace(/(\d)(?=(\d{3})+$)/g, "$1 ") + " caractères (plafond 500 000)") + `</table>
<p class="note">Vu, pas touché : le grand tableau des joueurs s'ouvre dans une fenêtre qui couvre tout l'écran, avec son propre titre et sans barre d'onglets. Il reste au milieu, 980 de large. Sur téléphone, le texte d'une page à lire commence à 16 du bord et la barre à 8 : un texte sans cadre garde 8 de marge, comme avant.</p>`;
  await planche("32-le-bord-gauche-apres", "Le bord gauche : le site construit", "Ton choix de la planche 31 (B, toute la largeur), codé et mesuré. Avant, après.", ins(corps), path.join(__dirname, "planches"), STYLE32);
}
/* Planche 33 : les trois blocs plus etroits que la page reprennent le milieu de la bande de la barre
   d'onglets (Alexandre, sur la planche 32 : « Ben je pense que ca doit etre centre non ? »).
   Avant : captures/lot7-milieu-avant et lot7-milieu-avant-768 (le site du lot + comme-avant-gauche.css,
   c'est-a-dire le site en ligne du 7/12). Apres : lot7-milieu et lot7-milieu-768 (le site du lot).
   Le site d'avant la reunion : lot7-alignement-apres (site de 281541da1), pour verifier que la colonne
   « avant » est bien ce qui etait en ligne. */
async function planche33() {
  const ecarts = [], AV = "lot7-milieu-avant", AP = "lot7-milieu", AV768 = "lot7-milieu-avant-768", AP768 = "lot7-milieu-768", ANCIEN = "lot7-alignement-apres", LARGEURS = [1024, 1280, 1440];
  const liste = d => fs.readdirSync(path.join(CAP(d), "alignement")).filter(f => /_fr_1280[.]json$/.test(f)).map(f => f.replace(/_fr_1280[.]json$/, "")).sort();
  const noms = liste(AP), TROIS = ["a09-calendrier", "a12-tournoi", "a13-avertissement"], AUTRES = noms.filter(f => !TROIS.includes(f));
  const PETITS = { "a09-calendrier": 420, "a12-tournoi": 560, "a13-avertissement": 640 };
  if (noms.length !== 13 || liste(AV).join() !== noms.join()) ecarts.push("scenes : " + noms.length + " apres, " + liste(AV).length + " avant");
  const dossier = (d, L) => L === 768 ? (d === AP ? AP768 : AV768) : d;
  const sc = (d, f, L) => scene(dossier(d, L || 1280), "alignement", f, "fr", L || 1280);
  const contenu = (d, f, L) => { const b = (sc(d, f, L).blocs || []).filter(x => !/^footer/.test(x[0])); if (!b.length) return [null, null, null];
    const g = Math.min(...b.map(x => x[1])), dr = Math.max(...b.map(x => x[2])); return [g, dr, Math.round((dr - g) * 10) / 10]; };
  const barre = (d, f, L) => sc(d, f, L).barre || [];
  const memesBlocs = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1] && x[2] === b[i][2] && Math.abs(x[3] - b[i][3]) <= 2);
  /* Les trois blocs : au milieu de la bande (meme vide a gauche et a droite), a 768, 1024, 1280 et 1440 ;
     avant, ils etaient au bord gauche ; leur largeur n'a pas change. */
  const vides = {};
  for (const f of TROIS) for (const L of [768, ...LARGEURS]) {
    const b = barre(AP, f, L), c = contenu(AP, f, L), a = contenu(AV, f, L), s = sc(AP, f, L);
    if (c[0] == null || a[0] == null) { ecarts.push(f + " " + L + " : pas de releve"); continue; }
    const g = Math.round((c[0] - b[0]) * 10) / 10, d = Math.round((b[1] - c[1]) * 10) / 10; vides[f + L] = [g, d];
    if (Math.abs(g - d) > 0.5 || g < 0) ecarts.push(f + " " + L + " : " + g + " a gauche, " + d + " a droite");
    if (Math.abs(a[0] - b[0]) > 0.5) ecarts.push(f + " " + L + " : avant, le bloc n'etait pas au bord gauche (" + a[0] + ")");
    if (c[2] !== a[2]) ecarts.push(f + " " + L + " : la largeur a change, " + a[2] + " puis " + c[2]);
    if (L >= 1024 && c[2] !== PETITS[f]) ecarts.push(f + " " + L + " : " + c[2] + " de large au lieu de " + PETITS[f]);
    if (JSON.stringify(b) !== JSON.stringify(barre(AV, f, L))) ecarts.push(f + " " + L + " : la barre a bouge");
    if (!s.page || s.page.large > s.page.fenetre) ecarts.push(f + " " + L + " : la page depasse");
    if (Math.abs((sc(AP, f, L).blocs[0] || [])[3] - (sc(AV, f, L).blocs[0] || [])[3]) > 2) ecarts.push(f + " " + L + " : le bloc a change de hauteur dans la page");
  }
  /* Le telephone : les trois blocs comme avant, au point pres. */
  for (const f of TROIS) { if (!memesBlocs(sc(AP, f, 360).blocs, sc(AV, f, 360).blocs)) ecarts.push(f + " : le telephone a bouge");
    const p360 = sc(AP, f, 360).page; if (!p360 || p360.large > p360.fenetre) ecarts.push(f + " : la page depasse sur telephone"); }
  /* Les dix autres ecrans de l'appli : rien ne bouge, a 360, 1024, 1280 et 1440. */
  for (const f of AUTRES) for (const L of [360, ...LARGEURS]) { const s = sc(AP, f, L);
    if (!memesBlocs(s.blocs, sc(AV, f, L).blocs)) ecarts.push(f + " " + L + " : a bouge");
    if (L > 360 && (contenu(AP, f, L)[0] !== barre(AP, f, L)[0])) ecarts.push(f + " " + L + " : le contenu ne part plus du bord de la barre");
    if (!s.page || s.page.large > s.page.fenetre) ecarts.push(f + " " + L + " : la page depasse"); }
  /* La colonne « avant » est bien le site d'avant : memes blocs que sur le site de 281541da1. */
  let commeEnLigne = 0;
  for (const f of noms) for (const L of [360, ...LARGEURS]) { if (memesBlocs(sc(AV, f, L).blocs, scene(ANCIEN, "alignement", f, "fr", L).blocs)) commeEnLigne++; else ecarts.push(f + " " + L + " : la colonne « avant » n'est pas le site d'avant"); }
  const POIDS = fs.statSync(path.join(RACINE, "src", "site", "de", "index.html")).size;
  if (POIDS >= 500000) ecarts.push("page allemande : " + POIDS);
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.slice(0, 30).join(" ; ")); process.exit(1); }

  const STYLE33 = STYLE + `.img.gd::before{left:var(--g)}.img.gd::after{left:var(--d)}.img.guide::before,.img.guide::after{z-index:1}.rang.deux .vue{flex:none}.rang.trois .vue{flex:none}`;
  const vueG = (titre, c, large, b, k) => `<div class="vue"><small>${titre}</small><span class="img${b ? " guide gd" : ""} bas" style="width:${Math.round(large)}px${b ? ";--g:" + (Math.round(b[0] * k * 10) / 10 - 1) + "px;--d:" + Math.round(b[1] * k * 10) / 10 + "px" : ""}"><img src="${c.src}" alt="" style="width:${Math.round(large)}px"></span></div>`;
  /* Le cadrage : le calendrier et l'arene depuis le haut de la page, l'avertissement autour de sa ligne. */
  const HAUT = { "a09-calendrier": 620, "a12-tournoi": 620, "a13-avertissement": 360 };
  const yDe = (d, f, L) => f === "a13-avertissement" ? Math.max(0, Math.round((sc(d, f, L).blocs[0] || [0, 0, 0, 300])[3]) - 250) : 0;
  const img = async (d, f, L) => coupe(dossier(d, L), "alignement", f, "fr", L, 0, yDe(d, f, L), L, HAUT[f]);
  const de = (d, f, L) => { const c = contenu(d, f, L); return p(c[0]) + " à " + p(c[1]); };
  const NOM = { "a09-calendrier": "Calendrier", "a12-tournoi": "Tournoi, avant l'heure", "a13-avertissement": "Avertissement « ce navigateur ne garde pas ta progression »" };
  const K = 0.5;
  const rang = async (n, f) => `<div class="rang deux">${nom(n, NOM[f], PETITS[f] + " de large. De " + de(AV, f) + ", puis de " + de(AP, f) + " : " + p(vides[f + 1280][0]) + " de vide de chaque côté.")}` +
    vueG("Avant (en ligne ce matin) : au bord gauche", await img(AV, f, 1280), 1280 * K, barre(AV, f, 1280), K) + vueG("Après : au milieu", await img(AP, f, 1280), 1280 * K, barre(AP, f, 1280), K) + `</div>`;
  const K2 = 0.36;
  const autres = async (n, f) => `<div class="rang trois">${nom(n, NOM[f], [768, 1024, 1440].map(L => (L === 768 ? "Tablette de 768" : "Écran de " + L) + " : " + p(vides[f + L][0]) + " et " + p(vides[f + L][1])).join(". ") + ".")}` +
    (await Promise.all([768, 1024, 1440].map(async L => vueG(L === 768 ? "Tablette de 768" : "Ordinateur de " + L, await img(AP, f, L), L * K2, barre(AP, f, L), K2)))).join("") + `</div>`;
  const tel = async () => `<div class="rang">` + (await Promise.all(TROIS.map(async f => vueG(NOM[f].replace(/ « .*/, ""), await img(AP, f, 360), 300)))).join("") + `</div>`;
  let corps = `<h2><small>1. Ta réponse à la planche 32</small>« Ça doit être centré » : c'est fait</h2>
<p class="sous">Sur ordinateur, un bloc plus étroit que la page se place <b>au milieu</b> de la bande de la barre d'onglets. La règle est la même pour les trois blocs étroits du site : le calendrier, l'arène d'un tournoi et l'avertissement. Le reste du lot 7 ne bouge pas : les écrans et les pages à lire gardent toute la largeur de la barre. Les traits pointillés marquent les deux bords de la barre. Images réduites, ordinateur de 1280.</p>`;
  corps += await rang(1, "a09-calendrier") + await rang(2, "a12-tournoi") + await rang(3, "a13-avertissement");
  corps += `<h2><small>2. Aux autres largeurs, après</small>Le milieu tient sur tablette, sur un petit et sur un grand écran</h2>
<p class="sous">Le vide à gauche et le vide à droite du bloc, mesurés entre le bloc et les bords de la barre.</p>`;
  corps += await autres(4, "a09-calendrier") + await autres(5, "a12-tournoi") + await autres(6, "a13-avertissement");
  corps += `<h2><small>3. Sur téléphone</small>Rien ne change</h2><p class="sous">Sur un téléphone de 360, ces trois blocs prennent déjà toute la largeur de l'écran : ils sont au même endroit qu'avant, au point près.</p>` + await tel() + `
<table><tr><th>Vérifié sur le site construit</th><th>Résultat</th></tr>` +
    TR("Vide à gauche et vide à droite des trois blocs, à 768, 1024, 1280 et 1440", "<b>égaux</b> sur les 12 mesures") +
    TR("Largeur des trois blocs à 1280", "calendrier 420, arène 560, avertissement 640 : comme avant") +
    TR("Les trois blocs sur téléphone de 360", "comme avant, au point près") +
    TR("Les " + AUTRES.length + " autres écrans de l'appli mesurés, à 360, 1024, 1280 et 1440", "rien ne bouge, le contenu part toujours du bord de la barre") +
    TR("La barre d'onglets", "n'a pas bougé") +
    TR("Pages qui dépassent de l'écran", "0") +
    TR("La colonne « avant » comparée au site du 6/12 au soir", "la même sur " + commeEnLigne + " mesures sur " + noms.length * 4) +
    TR("Poids de la page allemande", String(POIDS).replace(/(\d)(?=(\d{3})+$)/g, "$1 ") + " caractères (plafond 500 000)") + `</table>
<p class="note">Je n'ai pas remesuré les 159 écrans du site : seules trois lignes de la feuille de style changent, une par bloc, et ces trois blocs sont tous sur cette planche. Vu, pas touché : dans une page à lire, le champ de recherche et une carte seule sur sa ligne restent à gauche, à leur place dans la grille. Le grand tableau des joueurs était déjà au milieu.</p>`;
  await planche("33-les-blocs-etroits-au-milieu", "Les blocs étroits : au milieu", "Tu as dit « ça doit être centré ». Le calendrier, l'arène d'un tournoi et l'avertissement reprennent le milieu. Avant, après.", ins(corps), path.join(__dirname, "planches"), STYLE33);
}
({ 29: planche29, 31: planche31, 32: planche32, 33: planche33 }[process.argv[2]] || planche30)().catch(e => { console.error(e); process.exit(1); });
