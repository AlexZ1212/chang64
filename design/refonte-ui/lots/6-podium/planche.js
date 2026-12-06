/* Refonte UI, lot « podium » (2026-12-06) : planche 27, des propositions pour
   les trois medailles du podium des tournois (elles montrent toutes « 1-0 »).

     node design/refonte-ui/lots/6-podium/dessins.js          (les dessins)
     cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/6-podium/scenes.js
          --largeurs=360,1280 --langues=fr --echelle=2 --sortie=../design/refonte-ui/captures/lot6-podium
     cd src && node -r <pont des modules> ../design/refonte-ui/lots/6-podium/planche.js

   Une rangee par variante : la fenetre de fin sur telephone, « Montrer en
   grand » sur ordinateur, puis les trois medailles a la loupe. Les mesures du
   tableau sont lues dans les releves des captures et dans dessins.json : la
   planche s'arrete si une proposition deplace quoi que ce soit du podium. */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const CAP = path.join(RACINE, "design", "refonte-ui", "captures", "lot6-podium", "podium");
const DESSINS = JSON.parse(fs.readFileSync(path.join(__dirname, "dessins.json"), "utf8"));
const MED = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));
const NOMS = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "site", "data", "badges-fr.json"), "utf8"));
const releve = (f, L) => JSON.parse(fs.readFileSync(path.join(CAP, f + "_fr_" + L + ".json"), "utf8")).scene;
/* Recadre une capture : x, y, l, h en points d'ecran (le telephone est pris a 2 pixels par point). */
async function coupe(f, L, x, y, l, h) {
  const src = path.join(CAP, f + "_fr_" + L + ".png"), k = 2, dest = path.join(CAP, "..", "coupes", f + "-" + L + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(src).extract({ left: Math.round(x * k), top: Math.round(y * k), width: Math.round(l * k), height: Math.round(h * k) }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const STYLE = `
.rang{align-items:flex-start}
.vue.tel img{width:306px}
.vue.ordi img{width:560px}
.vue.loupe img{width:538px}
table{border-collapse:collapse;margin:26px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top;max-width:250px}
td.ou{color:#96A5A5;max-width:300px}
td b{font-weight:600;color:#DDAE95}
`;
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»").replace(/ ([:;!?|])/g, "\u00a0$1").replace(/(\d) (points|sur|fois|médailles|pour)/g, "$1\u00a0$2") + "<");
const nom = (n, titre, texte, classe) => `<div class="nom"><i class="${classe || "lettre"}" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
const vue = (titre, src, classe) => `<div class="vue ${classe || ""}"><small>${titre}</small><img src="${src}" alt=""></div>`;
const p = x => String(Math.round(x * 10) / 10).replace(".", ",");

/* Les medailles du site qui portent deja exactement ce dessin (au calage pres). */
const noyau = x => x.replace(/<g data-cale="1"[^>]*>/, "").replace(/ transform="[^"]*"/g, "").replace(/\s+/g, " ");
const dejaPorte = sym => Object.keys(MED).filter(k => noyau(MED[k][1]) === noyau(sym));
const titreMed = id => "« " + NOMS[id][0] + " »";

(async () => {
  const V = ["0", "A", "B", "C", "D"];
  const TEXTE = {
    0: ["Aujourd'hui", "Les trois médailles portent le même dessin, « 1-0 » : celui de la médaille " + titreMed("mp_victoire") + " (gagner une partie contre un membre). Seule la couleur change."],
    A: [DESSINS.A.titre, "Un grand chiffre, dans la police du « 64 » du logo."],
    B: [DESSINS.B.titre, "La coupe des médailles de tournoi, le chiffre creusé dans le bol."],
    C: [DESSINS.C.titre, "Tes pièces, avec leurs contours : le roi pour le premier, la dame pour le deuxième, la tour pour le troisième."],
    D: [DESSINS.D.titre, "La pièce en bas à gauche, le chiffre en petit en haut à droite : la règle « en diagonale » que tu as choisie pour les médailles à petit dessin."]
  };
  /* Rien d'autre ne bouge : la boite du podium, des medailles, des noms et des marches est la meme dans toutes les variantes. */
  const cle = (f, L) => { const s = releve(f, L); return JSON.stringify([s.podium, s.marches.map(m => [m.medaille, m.nom, m.marche]), s.page]); };
  const ecarts = [];
  for (const ecran of ["fin", "grand"]) for (const L of [360, 1280]) for (const v of V.slice(1)) if (cle(ecran + "-" + v, L) !== cle(ecran + "-0", L)) ecarts.push(ecran + " " + v + " " + L);
  for (const v of V) for (const L of [360, 1280]) { const s = releve("fin-" + v, L), g = releve("grand-" + v, L);
    if (s.erreur || g.erreur || s.marches.length !== 3 || g.marches.length !== 3 || s.marches.some(m => m.dessins !== 1) || g.marches.some(m => m.dessins !== 1) || s.page.large > s.page.fenetre || g.page.large > g.page.fenetre) ecarts.push("releve " + v + " " + L); }
  if (ecarts.length) { console.error("ECARTS : " + ecarts.join(" ; ")); process.exit(1); }

  let corps = "";
  for (const v of V) {
    const s = releve("fin-" + v, 360), g = releve("grand-" + v, 1280), l = releve("loupe-" + v, 1280);
    const P = s.podium, G = g.podium, m0 = l.medailles[0], m2 = l.medailles[2];
    corps += `<div class="rang">${nom(v === "0" ? "–" : v, TEXTE[v][0], TEXTE[v][1], v === "0" ? "lettre gris" : "")}` +
      vue("Téléphone, la fenêtre de fin du tournoi", await coupe("fin-" + v, 360, P[0] - 10, P[1] - 10, P[2] + 20, P[3] + 20), "tel") +
      vue("Ordinateur, « Montrer en grand »", await coupe("grand-" + v, 1280, G[0] - 20, G[1] - 10, G[2] + 40, P[3] + 20), "ordi") +
      vue("Les trois médailles, à la loupe", await coupe("loupe-" + v, 1280, m0[0] - 20, m0[1] - (P[3] + 20 - m0[3]) / 2, m2[0] + m2[2] - m0[0] + 40, P[3] + 20), "loupe") + `</div>`;
  }
  /* Le tableau */
  const s0 = releve("fin-0", 360), g0 = releve("grand-0", 1280), tailles = p(s0.marches[1].medaille[2]) + " pour le premier, " + p(s0.marches[0].medaille[2]) + " pour les deux autres";
  const deja = v => { const t = ["or", "argent", "bronze"].map(m => dejaPorte(DESSINS[v][m])); return t; };
  const dC = deja("C"), nb = l => l.length + (l.length > 1 ? " médailles" : " médaille");
  for (const v of ["A", "B", "D"]) if (deja(v).some(l => l.length)) { console.error("dessin deja porte : " + v); process.exit(1); }
  const L5 = (a, ...c) => `<tr><td class="ou">${a}</td>${c.map((x, i) => `<td>${i ? "<b>" + x + "</b>" : x}</td>`).join("")}</tr>`;
  corps += `<table><tr><th></th><th>Aujourd'hui</th><th>A</th><th>B</th><th>C</th><th>D</th></tr>` +
    L5("Ce que porte la médaille", "le score « 1-0 », trois fois", "le rang", "la coupe et le rang", "la pièce", "la pièce et le rang") +
    L5("La médaille dit la place sans sa couleur", "non", "oui", "oui", "oui", "oui") +
    L5("Le rang est écrit deux fois, sur la médaille et sur la marche", "non", "oui", "oui", "non", "oui") +
    L5("Dessin déjà porté par une médaille de la collection", "oui : " + titreMed("mp_victoire"), "non", "non", "oui : le roi (" + dC[0].map(titreMed).join(", ") + "), la dame (" + dC[1].map(titreMed).join(", ") + "), la tour (" + dC[2].map(titreMed).join(", ") + ")", "non") +
    L5("Taille des médailles", tailles, "la même", "la même", "la même", "la même") +
    L5("Place du podium, des noms et des marches, sur les deux écrans, téléphone et ordinateur", p(s0.podium[2]) + " sur " + p(s0.podium[3]) + " sur téléphone, " + p(g0.podium[2]) + " sur " + p(g0.podium[3]) + " en grand sur ordinateur", "la même", "la même", "la même", "la même") +
    L5("Page qui dépasse de l'écran", "non", "non", "non", "non", "non") + `</table>` +
    `<p class="note">Seul le dessin gravé change : le moteur des médailles, les trois métaux, les tailles, les noms et les marches restent ceux du site. Le podium est le même aux trois endroits où il paraît (la fenêtre de fin, l'écran de l'enseignant quand le tournoi est fini, « Montrer en grand »). Le tournoi montré est inventé. Dans A, B et D les trois chiffres ont la même taille. Dans D, la taille de chaque pièce vient de la règle des médailles à petit dessin (une case de 27 sur 34) : la dame, plus large que haute, y paraît plus petite que la tour.</p>`;
  await planche("27-medailles-du-podium", "Tournois : les trois médailles du podium", "Aujourd'hui l'or, l'argent et le bronze portent le même dessin, « 1-0 ». Quatre propositions, <b>A</b> à <b>D</b>, gravées par le moteur des médailles du site et montrées là où le podium paraît. Rien n'est codé.", ins(corps), path.join(__dirname, "planches"), STYLE);
})().catch(e => { console.error(e); process.exit(1); });
