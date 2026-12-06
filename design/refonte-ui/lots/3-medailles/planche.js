/* Refonte UI, lot 3 « medailles » : les planches completes avant/apres
   (2026-12-06). Toutes les medailles qui portent un petit dessin, famille par
   famille : a gauche la medaille d'aujourd'hui, a droite la meme, recomposee
   « en diagonale, avec un vrai vide » (recomposer.js -> apres.json).

     node planche.js            planches 12 a 14 (toutes les medailles) et 15 (les mesures)

   Les medailles sont dessinees comme dans le site (meme rendu que bxMedaille). */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const { medaille } = require("../../passe2/outils/medaille.js");
const SORTIE = path.join(__dirname, "planches");
/* Avant : le dessin du commit du lot 2 (le fichier de travail peut deja porter l'apres). */
const AVANT = JSON.parse(cp.execSync("git show 7d2e8c72b:src/badges-medailles.json", { cwd: RACINE, maxBuffer: 1 << 26 }).toString());
const APRES = JSON.parse(fs.readFileSync(path.join(__dirname, "apres.json"), "utf8"));
const MES = JSON.parse(fs.readFileSync(path.join(__dirname, "mesures.json"), "utf8"));
const CAT = require(path.join(RACINE, "src", "badges-catalogue.js"));
const UI = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-textes", "fr.json"), "utf8"))._ui;
const nom = {}, fam = {}, ordre = [];
for (const b of CAT) { nom[b[0]] = b[3]; fam[b[0]] = b[1]; if (APRES[b[0]]) ordre.push(b[0]); }
for (const id of Object.keys(APRES)) if (!ordre.includes(id)) { ordre.push(id); nom[id] = nom[id] || id; fam[id] = fam[id] || "autres"; }
const STYLE = `
.grille{display:grid;grid-template-columns:repeat(5,1fr);gap:18px 10px;margin:8px 0 26px}
.paire{display:flex;flex-direction:column;align-items:center;gap:6px}
.paire .deux{display:flex;gap:8px;align-items:center}
.paire .deux svg{display:block}
.paire b{font:500 13px/1.25 Archivo;color:#EAECEA;text-align:center;max-width:170px}
.paire b i{font-style:normal;color:#96A5A5;margin-right:5px;font-family:'JetBrains Mono',monospace;font-size:11.5px}
.paire small{font:400 11.5px Archivo;color:#96A5A5}
.paire small em{font-style:normal;color:#DDAE95}
.fleche{color:#96A5A5;font:400 13px Archivo}
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:26px 0 4px}
h2 small{font:400 14px Archivo;color:#96A5A5;margin-left:8px}
.legende{display:flex;gap:26px;align-items:center;margin:4px 0 18px;color:#96A5A5;font:400 14px Archivo}
table{border-collapse:collapse;margin:6px 0 22px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 22px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top}
td.ou{color:#96A5A5}
td b{font-weight:600;color:#DDAE95}
`;
/* Jamais « : ; ! ? » ni un guillemet seul en debut de ligne : espaces insecables dans le texte des planches. */
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?›|])/g, " $1") + "<");
const v = x => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
let numero = 0;
const num = {};
for (const id of ordre) num[id] = ++numero;
function paire(id) {
  const m = MES[id], T = 78;
  const mordu = m.avant.vide < .05 ? "se touchent" : "vide " + v(m.avant.vide);
  return `<div class="paire"><div class="deux">${medaille(AVANT[id][0], AVANT[id][1], { taille: T })}<span class="fleche">›</span>${medaille(AVANT[id][0], APRES[id], { taille: T })}</div><b><i>${num[id]}</i>${nom[id]}</b><small>${mordu} › <em>${v(m.apres.vide)}</em></small></div>`;
}
(async () => {
  /* Trois planches de taille voisine, coupees entre deux familles. */
  const familles = []; for (const id of ordre) { if (!familles.length || familles[familles.length - 1].f !== fam[id]) familles.push({ f: fam[id], ids: [] }); familles[familles.length - 1].ids.push(id); }
  const lots = [[], [], []], cible = ordre.length / 3; let n = 0, k = 0;
  for (const F of familles) { if (k < 2 && n >= cible * (k + 1) - 2) k++; lots[k].push(F); n += F.ids.length; }
  const legende = `<div class="legende"><span>Chaque case : la médaille <b style="color:#EAECEA;font-weight:500">d'aujourd'hui</b> › la même <b style="color:#EAECEA;font-weight:500">après</b>. Dessous, le vide mesuré entre les deux dessins, avant › après (il en faut 2,6).</span></div>`;
  for (let i = 0; i < 3; i++) {
    let corps = legende, c = 0;
    for (const F of lots[i]) { corps += `<h2>${UI["famille:" + F.f] || F.f} <small>${F.ids.length} médaille${F.ids.length > 1 ? "s" : ""}</small></h2><div class="grille">${F.ids.map(paire).join("")}</div>`; c += F.ids.length; }
    const a = num[lots[i][0].ids[0]], b = num[lots[i][lots[i].length - 1].ids.slice(-1)[0]];
    await planche((12 + i) + "-medailles-" + (i + 1) + "-sur-3", "Les médailles à petit dessin, " + (i + 1) + " sur 3 : n° " + a + " à " + b,
      i === 0 ? "Ton choix A de la planche 3, appliqué aux <b>" + ordre.length + " médailles</b> qui portent un petit dessin : la pièce en bas à gauche, le petit dessin en haut à droite, un vrai vide entre les deux." : "La suite : même règle, mêmes mesures.", ins(corps), SORTIE, STYLE);
  }
  /* Planche 15 : les mesures. */
  const L = ordre.map(id => MES[id]), mini = f => Math.min(...L.map(f)), maxi = f => Math.max(...L.map(f));
  const C = (a, b, c) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td></tr>`;
  const petits = ordre.filter(id => MES[id].apres.tours > 0);
  const corps = `<h2>La règle</h2><table><tr><th>Quoi</th><th>Aujourd'hui</th><th>Après</th></tr>` +
    C("Place du petit dessin", "glisse vers la pièce jusqu'à 1,8 de vide : il se loge dans ses creux", "<b>sa case, en haut à droite</b>, toujours la même") +
    C("Place de la pièce", "au milieu, un peu à gauche", "<b>sa case, en bas à gauche</b>, posée en bas") +
    C("Vide entre les deux dessins", v(mini(m => m.avant.vide)) + " à " + v(maxi(m => m.avant.vide)) + " (" + L.filter(m => m.avant.vide < 2.6).length + " médailles sous 2,6, dont " + L.filter(m => m.avant.vide < .05).length + " qui se touchent)", "<b>" + v(mini(m => m.apres.vide)) + " à " + v(maxi(m => m.apres.vide)) + "</b> (aucune sous 2,6)") +
    C("Taille du petit dessin (plus grand côté)", v(mini(m => Math.max(m.avant.accent.w, m.avant.accent.h))) + " à " + v(maxi(m => Math.max(m.avant.accent.w, m.avant.accent.h))), "<b>" + v(mini(m => Math.max(m.apres.accent.w, m.apres.accent.h))) + " à " + v(maxi(m => Math.max(m.apres.accent.w, m.apres.accent.h))) + "</b> : le même partout") +
    C("Point le plus loin du centre", v(mini(m => m.avant.rayon)) + " à " + v(maxi(m => m.avant.rayon)), v(mini(m => m.apres.rayon)) + " à " + v(maxi(m => m.apres.rayon)) + " (l'anneau est à 29,2 : rien ne le touche)") + `</table>` +
    `<p class="note">Les mesures sont en unités du dessin (le dessin d'une médaille fait 48 unités de côté). Le petit dessin est un peu plus petit qu'aujourd'hui (17 contre 20 en moyenne) : c'est ce qui laisse la place du vide.</p>` +
    `<h2>Les ${petits.length} médailles où le dessin a dû rapetisser <small>pour tenir le vide</small></h2><div class="grille">${petits.map(paire).join("")}</div>` +
    `<p class="note">Sur ces médailles, le dessin est haut et large à la fois (une tour, un livre, une coupe) : il perd 6 à 17 % de sa taille pour laisser le vide.</p>`;
  await planche("15-medailles-les-mesures", "Les médailles : la règle et les mesures", "Ce qui change, chiffré sur les " + ordre.length + " médailles.", ins(corps), SORTIE, STYLE);
})();
