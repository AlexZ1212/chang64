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
(process.argv[2] === "29" ? planche29 : planche30)().catch(e => { console.error(e); process.exit(1); });
