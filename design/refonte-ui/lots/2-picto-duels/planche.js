/* Refonte UI, lot 2 « picto des duels » : la planche avant/apres (2026-12-06).

   node planche.js

   Planche 11 : le dessin en grand, puis chaque endroit ou il apparait,
   capture sur le vrai site a 360 points (scenes.js), avant et apres. */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { planche, coupe, RACINE } = require("../../passe2/outils/planche.js");
const { medaille } = require("../../passe2/outils/medaille.js");
const CAP = path.join(RACINE, "design", "refonte-ui", "captures");
const AVANT = path.join(CAP, "lot2-duels-avant", "duels"), APRES = path.join(CAP, "lot2-duels-apres", "duels");
const SORTIE = path.join(__dirname, "planches");
const M_APRES = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));
/* Le dessin d'avant le lot : celui du dernier commit publie du socle. */
const M_AVANT = JSON.parse(cp.execSync("git show c96bf327d:src/badges-medailles.json", { cwd: RACINE, maxBuffer: 1 << 26 }).toString());
const STYLE = `
.rang{align-items:center}
.nom .lettre{width:34px}
.vue img{width:360px;outline:0;border-radius:0;-webkit-mask-image:linear-gradient(transparent,#000 22px,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(transparent,#000 22px,#000 calc(100% - 22px),transparent)}
.grand{display:flex;gap:26px;align-items:center}
.carre{width:150px;height:150px;border-radius:14px;display:grid;place-items:center;background:#211f1d;border:1px solid rgba(221,174,149,.26);color:#DDAE95;--oeil:#211f1d}
.carre svg{width:112px;height:112px}
.med{display:flex;gap:12px;align-items:center}
table{border-collapse:collapse;margin:6px 0 22px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 22px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top}
td.ou{color:#96A5A5}
td b{font-weight:600;color:#DDAE95}
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:30px 0 6px}
h2 small{font:400 14px Archivo;color:#96A5A5;margin-left:8px}
`;
const vue = (titre, src) => `<div class="vue"><small>${titre}</small><img src="${src}" alt=""></div>`;
const dessin = M => `<div class="grand"><div class="carre"><svg viewBox="-24 -24 48 48">${M.duel_gagne[1]}</svg></div><div class="med">${medaille("argent", M.duel_gagne[1], { taille: 150 })}${medaille("argent", M.duel_gagne[1], { taille: 54 })}${medaille("ombre", M.duel_gagne[1], { taille: 54 })}</div></div>`;
const LIEUX = [
  ["1-menu", "Menu", "La ligne « Duels entre membres ». Le texte reste à la même place, le dessin est centré sur la colonne des pictos.", 198, 150],
  ["2-carte", "Carte de Résoudre", "« Duel d'exercices » : même carré, même taille de dessin que les autres cartes.", 186, 150],
  ["3-fenetre", "Fenêtre de duel", "La médaille en tête de la fenêtre, quand le duel est fini. Elle y est dorée, comme l'emblème de toutes les fenêtres du site.", 262, 200],
  ["4-liste-gagnee", "Médaille « Touché ! » gagnée", "Dans la liste des médailles.", 232, 122],
  ["5-liste-a-gagner", "Médaille « Touché ! » à gagner", "La même, pas encore gagnée.", 232, 122]
];
(async () => {
  let corps = `<div class="rang"><div class="nom"><i class="lettre gris" style="font-style:normal">=</i><b>Le dessin d'aujourd'hui</b><span>Deux épées croisées.</span></div>${dessin(M_AVANT)}</div>` +
    `<div class="rang"><div class="nom"><i class="lettre" style="font-style:normal">A</i><b>Le dessin choisi</b><span>Deux cavaliers face à face, un clair et un sombre. Mesurés : même hauteur, même pied, nez à nez au milieu.</span></div>${dessin(M_APRES)}</div>`;
  for (let i = 0; i < LIEUX.length; i++) {
    const [f, nom, texte, y, h] = LIEUX[i];
    const a = await coupe(path.join(AVANT, f + "_fr_360.png"), path.join(CAP, "lot2-coupes", f + "-avant.png"), y, h);
    const b = await coupe(path.join(APRES, f + "_fr_360.png"), path.join(CAP, "lot2-coupes", f + "-apres.png"), y, h);
    corps += `<div class="rang"><div class="nom"><i class="lettre" style="font-style:normal">${i + 1}</i><b>${nom}</b><span>${texte}</span></div>${vue("Aujourd'hui", a)}${vue("Après", b)}</div>`;
  }
  const e = await coupe(path.join(APRES, "1b-menu-etroit_fr_360.png"), path.join(CAP, "lot2-coupes", "1b-menu-etroit.png"), 198, 150);
  const l = await coupe(path.join(APRES, "1-menu_fr_360.png"), path.join(CAP, "lot2-coupes", "1-menu-apres.png"), 198, 150);
  corps += `<h2>Une question : la taille dans le menu</h2>` +
    `<div class="rang"><div class="nom"><i class="lettre" style="font-style:normal">6</i><b>Deux tailles possibles</b><span>Deux cavaliers côte à côte sont plus larges qu'un picto ordinaire. À gauche, ils gardent une taille lisible et dépassent un peu de la colonne. À droite, ils tiennent dans la colonne, mais ils sont petits.</span></div>${vue("A | Lisible : 14 points de haut, 27 de large", l)}${vue("B | Dans la colonne : 10 points de haut, 19 de large", e)}</div>`;
  const C = (a, b, c) => `<tr><td class="ou">${a}</td><td>${b}</td><td>${c}</td></tr>`;
  corps += `<h2>Les mesures <small>relevées dans le navigateur, en points</small></h2><table><tr><th>Où</th><th>Aujourd'hui</th><th>Après</th></tr>` +
    C("Menu : début du texte de chaque ligne", "96,2", "96,2") +
    C("Menu : milieu de la colonne des pictos", "76,2", "76,2") +
    C("Menu : hauteur de la ligne", "46", "46") +
    C("Menu : taille du dessin", "16 sur 17", "<b>27 sur 14</b> (les autres pictos : 11 à 20 de large)") +
    C("Carte : carré et place du dessin", "56 et 40", "56 et 40") +
    C("Carte : taille du dessin", "33 sur 33", "<b>37 sur 20</b> (les autres cartes : 24 à 37 de large)") +
    C("Médaille : fenêtre de duel, liste", "84 et 54", "84 et 54") + `</table>` +
    `<p class="note">Une seule médaille portait les deux épées croisées : « Touché ! ». Le menu et la carte reprennent son dessin tel quel, comme tous les pictos du site. Deux autres médailles portent une épée seule, en petit, à côté d'une pièce (« Premier boss », « Traxler ») : elles ne parlent pas de duel et ne sont pas touchées par ce lot.</p>`;
  await planche("11-picto-des-duels", "Le picto des duels : deux cavaliers face à face", "Ton choix de la planche 1, branché dans le vrai site. À gauche le site d'aujourd'hui, à droite le site après le lot, <b>partout où le picto apparaît</b>.", corps, SORTIE, STYLE);
})();
