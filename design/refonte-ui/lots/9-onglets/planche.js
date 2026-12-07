/* Planche 40 (lot 9 « onglets », 7/12) : la barre d'onglets, avant et apres.
   Depuis src/ : node ../design/refonte-ui/lots/9-onglets/planche.js [dossier-apres]
   Coupe la barre dans les captures du banc (scenes.js) et note les blancs mesures. */
const fs = require("fs"), path = require("path"), url = require("url"), sharp = require("sharp");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const { planche } = require(path.join(RACINE, "design", "refonte-ui", "passe2", "outils", "planche.js"));
const CAP = path.join(RACINE, "design", "refonte-ui", "captures"), APRES = process.argv[2] || "lot9-essaiA";
const M = require("./mesures.js");
if (M.erreurs.length) throw new Error("erreurs : " + M.erreurs.join(" ; "));
if (M.defile.length) throw new Error("la barre se met a defiler : " + M.defile.join(", "));
if (M.pireApres > 0.2) throw new Error("blancs inegaux apres : " + M.pireApres);
const COUPES = path.join(CAP, "lot9-coupes"); fs.mkdirSync(COUPES, { recursive: true });
const lire = (d, f) => JSON.parse(fs.readFileSync(path.join(CAP, d, "onglets", f + ".json"), "utf8"));
async function coupe(d, f) {
  const j = lire(d, f), b = j.scene.barre, src = path.join(CAP, d, "onglets", f + ".png"), dest = path.join(COUPES, d + "-" + f + ".png");
  const m = await sharp(src).metadata(), left = Math.max(0, Math.round((b[0] - 6) * 2)), top = Math.max(0, Math.round((b[1] - 6) * 2));
  await sharp(src).extract({ left, top, width: Math.min(Math.round((b[2] + 12) * 2), m.width - left), height: Math.min(Math.round((b[3] + 12) * 2), m.height - top) }).toFile(dest);
  return { src: url.pathToFileURL(dest).href, j };
}
const ins = s => s.replace(/ ([:;!?»])/g, " $1").replace(/« /g, "« ");
const blancs = t => t.map(x => String(x).replace(".", ",")).join(" | ");
(async () => {
  let corps = "", n = 0;
  const rang = async (titre, note, f, large) => {
    n++;
    const a = await coupe("lot9-avant", f), p = await coupe(APRES, f), w = large ? 1100 : 520;
    corps += `<div class="rang" style="display:block"><div style="display:flex;gap:14px;align-items:baseline;margin-bottom:8px"><b class="cle">${n}</b><div><b>${ins(titre)}</b><br><small>${ins(note)}</small></div></div>
<div style="display:flex;gap:20px;flex-wrap:wrap">
<div class="opt" style="width:${w}px;box-sizing:content-box"><small>Avant | blancs entre les mots : ${blancs(a.j.scene.blancs)}</small><img src="${a.src}" style="width:${w}px;display:block;margin-top:6px"></div>
<div class="opt apres" style="width:${w}px;box-sizing:content-box"><small>Après | blancs entre les mots : ${blancs(p.j.scene.blancs)}</small><img src="${p.src}" style="width:${w}px;display:block;margin-top:6px"></div></div></div>`;
  };
  corps += `<h2><small>1. Téléphone de 360, en français</small>Le même blanc entre tous les mots</h2>
<p class="sous">Aujourd'hui, les cinq onglets ont la même largeur et chaque mot est centré dans le sien. Comme « Jouer » est court et « Apprendre » long, les blancs ne sont pas égaux : 22,5 points entre Jouer et Apprendre, 13 entre Apprendre et Résoudre. Après : chaque onglet prend la largeur de son mot, plus une part égale de la place qui reste. Les blancs sont égaux, et la marge est la même à gauche et à droite. La bulle de l'onglet allumé épouse son mot : elle est plus large sur « Apprendre » que sur « Jouer ».</p>`;
  await rang("Jouer allumé", "C'est ta capture.", "o1-jouer_fr_360");
  await rang("Apprendre allumé", "La bulle s'allonge avec le mot.", "o2-apprendre_fr_360");
  await rang("Explorer allumé", "Le dernier onglet.", "o3-explorer_fr_360");
  corps += `<h2><small>2. Les autres langues, téléphone de 360</small>La plus serrée et la plus déséquilibrée</h2><p class="sous">L'allemand a les mots les plus longs ; le polonais avait le plus grand écart (34,7 contre 18,2).</p>`;
  await rang("Allemand", "Barre pleine : rien ne défile.", "o1-jouer_de_360");
  await rang("Polonais", "", "o1-jouer_pl_360");
  corps += `<h2><small>3. Ordinateur de 1280</small>La même règle sur grand écran</h2>`;
  await rang("Français, 1280", "", "o2-apprendre_fr_1280", true);
  const T = (a, b, c) => `<tr><td>${ins(a)}</td><td>${ins(b)}</td><td>${ins(c)}</td></tr>`;
  corps += `<h2><small>4. Ce que j'ai mesuré</small>10 langues, 360 et 1280, trois onglets allumés</h2>
<table class="mesures"><tr><th>Contrôle</th><th>Avant</th><th>Après</th></tr>
${T("Plus grande différence entre deux blancs d'une même barre", String(M.pireAvant).replace(".", ",") + " points", "<b>" + String(M.pireApres).replace(".", ",") + " point</b> (arrondi de mesure)")}
${T("Marge à gauche et à droite des mots", "inégales (jusqu'à 25,2 contre 10,5 en polonais)", "égales")}
${T("La barre défile sur téléphone", "non", "non, dans les 10 langues")}
${T("Erreurs, débordement de page", "", "aucun")}
</table>
<p class="sous">Rien d'autre ne change : mêmes mots, même taille de texte, même bulle qui glisse d'un onglet à l'autre. Une ligne de style change, dans l'application et sur les pages à lire (règles, ouvertures), où les blancs sont aussi égaux. Elle remplace ton choix du 25/10, « onglets de même largeur » : la barre reste pleine, mais ce sont les blancs qui sont égaux, plus les onglets.</p>`;
  await planche("40-onglets", "La barre d'onglets rééquilibrée", ins("Ta remarque : « Apprendre est plus proche de Résoudre que de Jouer. Bref il faut tout rééquilibrer ». Ton choix A, codé et mesuré sur le site construit."), ins(corps), path.join(__dirname, "planches"),
    ".cle{display:inline-flex;width:30px;height:30px;border-radius:6px;background:#e6b297;color:#1b1f1f;align-items:center;justify-content:center;font-size:16px}table.mesures{border-collapse:collapse;width:100%;margin-top:10px}table.mesures td,table.mesures th{border-bottom:1px solid #333;padding:8px 10px;text-align:left;vertical-align:top}table.mesures th{color:#96A5A5;font-weight:500}h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:34px 0 6px}h2 small{display:block;font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#DDAE95;margin-bottom:6px}.sous{color:#96A5A5;max-width:1100px;margin:0 0 10px}.opt{border:1px solid rgba(234,236,234,.14);border-radius:12px;padding:12px;background:#151b1b}.opt.apres{border-color:#DDAE95}.opt small{color:#96A5A5;font-size:12.5px}.opt.apres small{color:#DDAE95}.rang small{color:#96A5A5}");
  console.log("planche 40 faite ; pire ecart avant", M.pireAvant, "apres", M.pireApres);
})();
