/* Refonte UI (2026-12-06), demande d'Alexandre : « un espacement identique
   autour de la bulle » de l'onglet allume. Planche 23 : la barre d'onglets a
   la loupe, avant et apres, et les mesures.

     cd src && node -r <pont des modules> ../design/refonte-ui/lots/5-pages-a-lire/planche_bulle.js

   Captures : scenes.js, groupe « bulles » (bulle-avant : le site d'avant la
   retouche ; bulle-apres : le site du moment ; bulle-langues : les 9 autres
   langues sur telephone). */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const CAP = path.join(RACINE, "design", "refonte-ui", "captures");
const fichier = (d, f, lang, L, ext) => path.join(CAP, d, "bulles", f + "_" + lang + "_" + L + "." + ext);
const releve = (d, f, lang, L) => JSON.parse(fs.readFileSync(fichier(d, f, lang, L, "json"), "utf8")).scene.bulles;
async function coupe(d, f, L, x, y, l, h) {
  const src = fichier(d, f, "fr", L, "png"), k = L <= 400 ? 2 : 1, dest = path.join(CAP, "bulle-coupes", [d, f, L, x, y].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(src).extract({ left: Math.round(x * k), top: Math.round(y * k), width: Math.round(l * k), height: Math.round(h * k) }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const STYLE = `
.rang{align-items:flex-start}
.vue img{width:440px;image-rendering:auto}
table{border-collapse:collapse;margin:26px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 30px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top}
td.ou{color:#96A5A5}
td b{font-weight:600;color:#DDAE95}
td em{font-style:normal;color:#E8907A}
`;
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1").replace(/(\d) (points|sur|fois)/g, "$1 $2") + "<");
const nom = (n, titre, texte) => `<div class="nom"><i class="lettre" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
const vue = (titre, src) => `<div class="vue"><small>${titre}</small><img src="${src}" alt=""></div>`;
const p = x => String(Math.round(x * 10) / 10).replace(".", ",");
const barre = (d, f, lang, L, sel) => releve(d, f, lang, L).find(b => b.ou === sel);
const quatre = b => b ? [b.haut, b.bas, b.gauche, b.droite] : null;
/* Une rangee qui defile depasse a droite : son ecart de droite ne se lit qu'en fin de course, il n'est pas compare. */
const dit = (b, bon) => { let q = quatre(b); if (!q) return "absente"; if (b.defile) q = q.slice(0, 3); const egal = Math.max(...q) - Math.min(...q) < .15; const t = "haut " + p(q[0]) + " | bas " + p(q[1]) + " | gauche " + p(q[2]) + (b.defile ? " | la rangée défile vers la droite" : " | droite " + p(q[3])); return egal ? (bon ? "<b>" + t + "</b>" : t) : "<em>" + t + "</em>"; };
const NOMS = { ".tc-cats#segLevel": "Contre l'ordinateur : la force", ".tc-cats#tcCats2": "Contre l'ordinateur : les familles de cadences", ".seg#segColor": "Contre l'ordinateur : la couleur", ".tc-cats#directCats": "Contre un ami : les familles de cadences" };
(async () => {
  let corps = `<div class="rang">${nom(1, "Onglet Jouer, téléphone", "Le début de la barre, grossi. La bulle était à 8 points du bord de la pastille à gauche, pour 5 en haut et en bas.")}` +
    vue("Aujourd'hui", await coupe("bulle-avant", "bulle-jouer", 360, 0, 44, 150, 62)) + vue("Après", await coupe("bulle-apres", "bulle-jouer", 360, 0, 44, 150, 62)) + `</div>`;
  corps += `<div class="rang">${nom(2, "Onglet Explorer, téléphone", "La fin de la barre : le même écart en trop se trouvait à droite du dernier onglet.")}` +
    vue("Aujourd'hui", await coupe("bulle-avant", "bulle-explorer", 360, 210, 44, 150, 62)) + vue("Après", await coupe("bulle-apres", "bulle-explorer", 360, 210, 44, 150, 62)) + `</div>`;
  const C = (a, b, c) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td></tr>`;
  corps += `<table><tr><th>Écart entre la bulle et le bord de la pastille, filet compris, en points</th><th>Aujourd'hui</th><th>Après</th></tr>` +
    [360, 768, 1280].map(L => C("Barre d'onglets de l'appli, " + (L === 360 ? "téléphone" : L === 768 ? "tablette" : "ordinateur"), dit(barre("bulle-avant", "bulle-explorer", "fr", L, "#tabsNav")), dit(barre("bulle-apres", "bulle-jouer", "fr", L, "#tabsNav"), 1))).join("");
  const LG = ["en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"].filter(l => fs.existsSync(fichier("bulle-langues", "bulle-jouer", l, 360, "json")));
  const autres = LG.map(l => [l, barre("bulle-langues", "bulle-jouer", l, 360, "#tabsNav")]);
  const pareil = autres.filter(([l, b]) => { const q = quatre(b); return q && Math.max(...q.slice(0, 3)) - Math.min(...q.slice(0, 3)) < .15 && (b.defile || Math.abs(q[3] - q[0]) < .15); });
  corps += C("Les " + LG.length + " autres langues, téléphone", "", "<b>" + pareil.length + " sur " + LG.length + " à " + p(quatre(autres[0][1])[0]) + " points partout</b>" + (autres.some(([l, b]) => b.defile) ? " (" + autres.filter(([l, b]) => b.defile).map(([l]) => l).join(", ") + " : la barre défile, l'écart de droite se voit en fin de course)" : ""));
  corps += C("Barre d'onglets des pages à lire (lot 5, pas encore en ligne)", "", dit(barre("bulle-apres", "bulle-page", "fr", 360, ".sitetabs"), 1)) + `</table>`;
  /* Les autres rangees en pastille de l'appli, relevees au passage */
  const vues = {};
  for (const f of ["bulle-partie", "bulle-ami", "bulle-jouer", "bulle-page"]) for (const b of releve("bulle-apres", f, "fr", 360)) if (b.ou !== "#tabsNav" && b.ou !== ".sitetabs" && !/^.langsw/.test(b.ou)) vues[b.ou] = b;
  corps += `<table><tr><th>Les autres rangées en pastille, relevées au passage (téléphone) : rien à corriger</th><th>Écarts</th></tr>` +
    Object.keys(vues).map(k => `<tr><td class="ou">${NOMS[k] || k}</td><td>${dit(vues[k])}</td></tr>`).join("") + `</table>` +
    `<p class="note">Rien d'autre ne change : mêmes onglets, mêmes tailles, même hauteur de barre. Les onglets gagnent ensemble 6 points de largeur.</p>`;
  await planche("23-bulle-des-onglets", "La bulle des onglets : le même espace tout autour", "Ta remarque sur la capture de ton téléphone. À gauche aujourd'hui, à droite après.", ins(corps), path.join(__dirname, "planches"), STYLE);
})();
