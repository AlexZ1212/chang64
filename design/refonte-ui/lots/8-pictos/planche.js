/* Refonte UI, lot 8 « pictos » (2026-12-07) : la planche 34, avant et propositions.

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/planche.js

   Lit les releves du banc : captures/lot8-avant (le site construit) et
   captures/lot8-essai-1 a 4 (les dessins candidats poses en maquette par
   scenes.js, le site n'est pas touche). Verifie avant de dessiner : le nombre
   de lignes, lesquelles sont pleines (encre.js), lesquelles ont le meme
   dessin, et que chaque candidat est bien pose, au trait, et different de
   tous les dessins du menu. S'arrete au premier ecart. */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const { mesure } = require("./encre.js");
const C = require("./candidats.json"), CP = require("./candidats-pleins.json");
const CAP = d => path.join(RACINE, "design", "refonte-ui", "captures", d, "pictos");
/* Les noms des lignes portent des espaces insecables (poses par le site) : ramenes a des espaces simples. */
const lire = (d, f) => { const s = JSON.parse(fs.readFileSync(path.join(CAP(d), f + "_fr_360.json"), "utf8")).scene || {};
  for (const l of s.lignes || []) l.nom = l.nom.replace(/[  ]/g, " "); if (s.carte) s.carte.nom = s.carte.nom.replace(/[  ]/g, " "); return s; };
/* Recadre une capture (2 pixels par point) : x, y, l, h en points d'ecran. */
async function coupe(d, f, x, y, l, h) {
  const src = path.join(CAP(d), f + "_fr_360.png"), dest = path.join(RACINE, "design", "refonte-ui", "captures", "lot8-coupes", [d, f, Math.round(x), Math.round(y), Math.round(l), Math.round(h)].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const m = await sharp(src).metadata(), k = m.width / 360, top = Math.max(0, Math.round(y * k));
  await sharp(src).extract({ left: Math.round(x * k), top, width: Math.round(l * k), height: Math.min(Math.round(h * k), m.height - top) }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const dDe = svg => { const m = [...svg.matchAll(/ d="([^"]+)"/g)]; return m.length === 1 ? m[0][1] : null; };
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1").replace(/(\d) (lignes|dessins|pictos|sur|fois|points|[A-D]\b|%)/g, "$1 $2") + "<");
const STYLE = `
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:38px 0 4px}
h2 small{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#DDAE95;display:block;margin-bottom:6px}
.sous{color:#96A5A5;max-width:900px;margin:0 0 12px;font-size:15px}
.sous b{color:#EAECEA;font-weight:600}
.grille{display:grid;grid-template-columns:repeat(9,150px);gap:8px;margin:6px 0 4px}
.rub{grid-column:1/-1;font:600 11.5px Archivo;letter-spacing:.08em;text-transform:uppercase;color:#96A5A5;margin:10px 0 0}
.tu{position:relative;background:#171E1F;border:1px solid rgba(234,236,234,.1);border-radius:8px;padding:12px 8px 9px;text-align:center}
.tu svg{display:block;margin:0 auto 8px;width:40px;height:40px}
.tu svg.duo{width:58px}
.tu .obj-fond{fill:none;stroke:rgba(234,236,234,.16);stroke-width:3}
.tu .obj-plein,.tu .obj-coche{fill:none;stroke:none}
.tu b{display:block;font:500 13px/1.25 Archivo;color:#EAECEA;min-height:32px}
.tu i{display:block;font:500 11.5px Archivo;font-style:normal;color:#96A5A5;margin-top:3px}
.tu.alerte{border-color:#DDAE95}
.tu.alerte i{color:#DDAE95}
.tu u{position:absolute;top:-9px;left:-9px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#DDAE95;color:#1c130e;font:600 12.5px Archivo;text-decoration:none}
.opt{flex:none;background:#171E1F;border:1px solid rgba(234,236,234,.1);border-radius:8px;padding:10px 10px 10px}
.opt.conseil{border-color:#DDAE95}
.opt small{display:flex;align-items:center;min-height:22px;color:#96A5A5;font:600 12px Archivo;letter-spacing:.05em;text-transform:uppercase;margin-bottom:8px}
.opt small b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#DDAE95;color:#1c130e;font:600 13px Archivo;margin-right:7px;letter-spacing:0}
.opt small em{font-style:normal;color:#DDAE95;margin-left:6px;text-transform:none;letter-spacing:0;font-weight:500}
.opt .gros{display:flex;gap:14px;justify-content:center;align-items:center;height:84px}
.opt .gros svg{width:64px;height:64px}
.opt img{display:block;border-radius:4px;margin-top:4px}
.opt p{margin:8px 0 0;color:#96A5A5;font-size:12.5px;line-height:1.35}
.rang{align-items:flex-start}
.nom{width:200px}
.deux{display:flex;gap:26px;align-items:flex-start}
.deux .vue img{width:360px}
table{border-collapse:collapse;margin:20px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top;max-width:520px}
td.ou{color:#96A5A5;max-width:360px}
td b{font-weight:600;color:#DDAE95}
`;
const nom = (n, titre, texte) => `<div class="nom"><i class="lettre" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
const TR = (a, ...c) => `<tr><td class="ou">${a}</td>${c.map(x => `<td>${x}</td>`).join("")}</tr>`;
/* Un dessin Phosphor en grand, dans la couleur des pictos du menu. */
const gros = d => `<svg viewBox="0 0 256 256" fill="#DDAE95"><path d="${d}"/></svg>`;
/* Le dessin d'une ligne, tel que la page l'a (pieces du site et anneau compris). */
const telQuel = l => l.svg.replace(/^<svg /, `<svg style="color:#DDAE95;--oeil:#171E1F;--obj:#DDAE95" `).replace(/ id="[^"]*"/g, "");

(async () => {
  const ecarts = [];
  const AV = "lot8-avant", membre = lire(AV, "m1-menu-haut").lignes || [], visiteur = lire(AV, "m3-menu-visiteur").lignes || [];
  const lignes = [...membre]; for (const l of visiteur) if (!lignes.some(x => x.nom === l.nom)) lignes.splice(1, 0, l);
  if (membre.length !== 21 || visiteur.length !== 17 || lignes.length !== 22) ecarts.push("lignes : " + membre.length + " membre, " + visiteur.length + " visiteur, " + lignes.length + " en tout");
  /* Plein, trait, pieces du site, anneau. */
  for (const l of lignes) {
    if (l.boite === "0 0 256 256") { const d = dDe(l.svg); if (!d) { ecarts.push(l.nom + " : pas de trace"); continue; } l.d = d; const m = await mesure(d); l.encre = m.encre; l.coeur = m.coeur; l.sorte = m.coeur > 12 ? "plein" : "trait"; }
    else if (/^-24 /.test(l.boite)) l.sorte = "pieces"; else if (l.boite === "0 0 36 36") l.sorte = "anneau"; else ecarts.push(l.nom + " : boite " + l.boite);
    if (!l.picto || l.picto[3] !== 20) ecarts.push(l.nom + " : picto haut de " + (l.picto && l.picto[3]));
  }
  const de = s => lignes.filter(l => l.sorte === s).map(l => l.nom);
  if (de("plein").join() !== "Mon compte,Meilleurs joueurs") ecarts.push("pleins : " + de("plein").join());
  if (de("pieces").join() !== "Parties en cours,Duels entre membres") ecarts.push("pieces : " + de("pieces").join());
  if (de("anneau").join() !== "Objectif du jour") ecarts.push("anneau : " + de("anneau").join());
  if (de("trait").length !== 17) ecarts.push("au trait : " + de("trait").length);
  /* Le meme dessin deux fois. */
  const parD = {}; for (const l of lignes) if (l.d) (parD[l.d] = parD[l.d] || []).push(l.nom);
  const doubles = Object.values(parD).filter(x => x.length > 1);
  if (doubles.length !== 1 || doubles[0].join() !== "Mes classes,Statistiques") ecarts.push("doubles : " + JSON.stringify(doubles));
  const L = n => lignes.find(l => l.nom === n) || (ecarts.push("ligne absente : " + n), {});
  if (L("Mes tournois").d !== C.ranking) ecarts.push("Mes tournois n'est pas le podium de Phosphor");
  if (L("Mes classes").d !== C["chart-bar"]) ecarts.push("Mes classes n'est pas l'histogramme de Phosphor");
  if (L("Mes amis").d !== C.users || L("Ma classe").d !== C["chalkboard-teacher"]) ecarts.push("Mes amis ou Ma classe : pas le dessin attendu");
  /* Tous les dessins Phosphor du site (inventaire.js, encre.js). */
  const ENCRE = JSON.parse(fs.readFileSync(path.join(__dirname, "encre.json"), "utf8")).filter(x => x.encre > 5);
  const pleinsSite = ENCRE.filter(x => x.plein);
  if (ENCRE.length < 30 || pleinsSite.length !== 4) ecarts.push("inventaire : " + ENCRE.length + " dessins, " + pleinsSite.length + " pleins");
  /* Les essais : chaque candidat est pose, au trait, et n'est le dessin d'aucune autre ligne. */
  const ESSAI = n => lire("lot8-essai-" + n, "m1-menu-haut").lignes || [];
  const POSES = { 1: { "Mon compte": "user", "Meilleurs joueurs": "ranking", "Mes tournois": "trophy", "Mes classes": "graduation-cap", "Statistiques": "chart-line-up" },
    2: { "Mon compte": "user", "Meilleurs joueurs": "trophy", "Mes tournois": "ranking", "Mes classes": "chalkboard", "Statistiques": "chart-pie-slice" },
    3: { "Mon compte": "user", "Meilleurs joueurs": "crown", "Mes tournois": "trophy", "Mes classes": "users-three", "Statistiques": "chart-line" },
    4: { "Mon compte": "user", "Meilleurs joueurs": "trophy", "Mes classes": "student" } };
  for (const [n, p] of Object.entries(POSES)) { const e = ESSAI(n); if (e.length !== 21) ecarts.push("essai " + n + " : " + e.length + " lignes");
    for (const [ligne, c] of Object.entries(p)) { const l = e.find(x => x.nom === ligne); if (!l || dDe(l.svg) !== C[c]) ecarts.push("essai " + n + " : " + ligne + " ne porte pas " + c); }
    /* Aucun dessin en double dans le menu de l'essai. */
    const vus = {}; for (const l of e) { const d = l.boite === "0 0 256 256" ? dDe(l.svg) : null; if (d) (vus[d] = vus[d] || []).push(l.nom); }
    for (const x of Object.values(vus)) if (x.length > 1) ecarts.push("essai " + n + " : meme dessin pour " + x.join(" et ")); }
  for (const c of ["user", "trophy", "ranking", "crown", "graduation-cap", "chalkboard", "users-three", "student", "chart-line-up", "chart-pie-slice", "chart-line"]) {
    const m = await mesure(C[c]); if (m.coeur > 12) ecarts.push("candidat " + c + " : plein (coeur " + m.coeur + ")"); }
  /* Les cartes : « Charger une partie » et la bibliotheque ont le meme dessin (a l'echelle pres). */
  const cA = lire(AV, "c1-analyser").carte || {}, cE = lire(AV, "c2-explorer").carte || {};
  const sansEchelle = s => (s || "").replace(/<g transform="scale\([^)]*\)">/, "<g>");
  if (!cA.svg || sansEchelle(cA.svg) !== sansEchelle(cE.svg)) ecarts.push("cartes : les deux dessins ne sont pas les memes");
  if (!/^Charger une partie/.test(cA.nom) || !/^Bibliothèque/.test(cE.nom)) ecarts.push("cartes : " + cA.nom + " | " + cE.nom);
  const CARTES = { 1: "file-arrow-down", 2: "clipboard-text", 3: "tray-arrow-down" };
  for (const [n, c] of Object.entries(CARTES)) { const k = lire("lot8-essai-" + n, "c1-analyser").carte || {}; if (!k.svg || dDe(k.svg) !== CP[c]) ecarts.push("essai " + n + " : la carte ne porte pas " + c); }
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.slice(0, 30).join(" ; ")); process.exit(1); }

  /* ---- 1. Le releve : les 22 lignes. ---- */
  const NUM = { "Mon compte": 1, "Meilleurs joueurs": 1, "Mes classes": 2, "Statistiques": 2, "Mes tournois": 3 };
  const MOT = { trait: "au trait", plein: "plein", pieces: "pièces du site", anneau: "anneau" };
  let grille = "", rub = "";
  for (const l of lignes) { if (l.rubrique !== rub) { rub = l.rubrique; grille += `<p class="rub">${rub}</p>`; }
    grille += `<div class="tu${NUM[l.nom] ? " alerte" : ""}">${NUM[l.nom] ? "<u>" + NUM[l.nom] + "</u>" : ""}${telQuel(l).replace('class="tiroir-ico duo"', 'class="duo"')}<b>${l.nom}</b><i>${l.nom === "Mes tournois" ? "au trait, voisin de l'histogramme" : NUM[l.nom] === 2 ? "au trait, même dessin" : MOT[l.sorte]}</i></div>`; }
  let corps = `<h2><small>1. Ce que j'ai mesuré sur le site construit</small>Les 22 lignes du menu et leur picto</h2>
<p class="sous">21 lignes pour un membre, plus « Reprendre sur un autre appareil » pour un visiteur. Chaque dessin est celui que la page affiche, agrandi. <b>1</b> : deux pictos pleins parmi 17 au trait. <b>2</b> : le même histogramme pour « Mes classes » et « Statistiques ». <b>3</b> : le podium de « Mes tournois » leur ressemble.</p>
<div class="grille">${grille}</div>
<p class="note">Je ne rouvre pas trois lignes que tu as déjà tranchées : les deux pions de « Parties en cours » (22/11), les deux cavaliers de « Duels entre membres » (lot 2, 6/12) et l'anneau de « Objectif du jour ». Les deux premières portent le dessin de leur carte dans Jouer et dans Résoudre.</p>`;

  /* ---- 2. Les questions. ---- */
  const y = (lst, n) => lst.find(l => l.nom === n).picto[1];
  const ligne = async (d, n, combien) => `<img src="${await coupe(d, "m1-menu-haut", 48, y(d === AV ? membre : ESSAI(d.slice(-1)), n) - 13, 304, 46 * (combien || 1))}" alt="" style="width:304px">`;
  const opt = (lettre, titre, dessins, images, texte, conseil) => `<div class="opt${conseil ? " conseil" : ""}"><small>${lettre ? "<b>" + lettre + "</b>" : ""}${titre}${conseil ? "<em>conseillé</em>" : ""}</small><div class="gros">${dessins.join("")}</div>${images.join("")}${texte ? `<p style="max-width:304px">${texte}</p>` : ""}</div>`;
  const E = n => "lot8-essai-" + n;
  corps += `<h2><small>2. Quatre questions sur le menu</small>Un picto, un sens, un trait</h2>
<p class="sous">Les candidats viennent de la même famille que les 17 pictos au trait du menu (Phosphor, graisse normale). Sous chaque dessin, la vraie ligne du menu : le candidat est posé sur le site construit, en maquette, téléphone de 360.</p>`;
  corps += `<div class="rang">${nom(1, "Mon compte", "Plein aujourd'hui (" + String(L("Mon compte").encre).replace(".", ",") + " % de sa case couverte). Le même bonhomme, au trait.")}` +
    opt("", "Aujourd'hui", [telQuel(L("Mon compte"))], [await ligne(AV, "Mon compte")]) +
    opt("A", "Au trait", [gros(C.user)], [await ligne(E(1), "Mon compte")], "", true) + `</div>`;
  corps += `<div class="rang">${nom(2, "Meilleurs joueurs et Mes tournois", "La coupe est pleine. Et elle a deux sens : « Meilleurs joueurs » dans le menu, le tournoi sur sa carte et dans l'arène (un pion et une coupe).")}` +
    opt("", "Aujourd'hui", [telQuel(L("Meilleurs joueurs")), telQuel(L("Mes tournois"))], [await ligne(AV, "Meilleurs joueurs"), await ligne(AV, "Mes tournois")]) +
    opt("A", "On échange", [gros(C.ranking), gros(C.trophy)], [await ligne(E(1), "Meilleurs joueurs"), await ligne(E(1), "Mes tournois")], "Le podium pour le classement, la coupe pour les tournois : la coupe veut dire « tournoi » partout.", true) +
    opt("B", "Chacun garde le sien", [gros(C.trophy), gros(C.ranking)], [await ligne(E(2), "Meilleurs joueurs"), await ligne(E(2), "Mes tournois")], "La coupe passe au trait, rien d'autre. Elle garde ses deux sens.") +
    opt("C", "Couronne et coupe", [gros(C.crown), gros(C.trophy)], [await ligne(E(3), "Meilleurs joueurs"), await ligne(E(3), "Mes tournois")], "Une couronne pour les meilleurs, la coupe pour les tournois. Plus de podium dans le menu.") + `</div>`;
  corps += `<div class="rang">${nom(3, "Mes classes", "Le même histogramme que « Statistiques ». Chaque candidat est montré sous « Ma classe », sa voisine dans le menu.")}` +
    opt("", "Aujourd'hui", [telQuel(L("Mes classes"))], [await ligne(AV, "Ma classe", 2)]) +
    opt("A", "Toque", [gros(C["graduation-cap"])], [await ligne(E(1), "Ma classe", 2)], "Ne ressemble à aucune autre ligne.", true) +
    opt("B", "Tableau", [gros(C.chalkboard)], [await ligne(E(2), "Ma classe", 2)], "Proche de « Ma classe » : le même tableau, sans la personne.") +
    opt("C", "Groupe de trois", [gros(C["users-three"])], [await ligne(E(3), "Ma classe", 2)], "Proche de « Mes amis » (deux personnes). C'est aussi le dessin d'un club sur les cartes.") +
    opt("D", "Élève", [gros(C.student)], [await ligne(E(4), "Ma classe", 2)], "Une personne avec la toque. Petit, moins lisible.") + `</div>`;
  corps += `<div class="rang">${nom(4, "Statistiques", "Si « Mes classes » change, l'histogramme n'est plus en double. Il reste voisin du podium. Montré entre ses deux voisines.")}` +
    opt("", "Aujourd'hui", [telQuel(L("Statistiques"))], [await ligne(AV, "Défis de la semaine", 3)]) +
    opt("A", "Courbe qui monte", [gros(C["chart-line-up"])], [await ligne(E(1), "Défis de la semaine", 3)], "", true) +
    opt("B", "Camembert", [gros(C["chart-pie-slice"])], [await ligne(E(2), "Défis de la semaine", 3)]) +
    opt("C", "Courbe", [gros(C["chart-line"])], [await ligne(E(3), "Défis de la semaine", 3)]) + `</div>`;

  /* ---- 3. Le menu entier. ---- */
  corps += `<h2><small>3. Le menu d'un membre, téléphone de 360</small>Aujourd'hui, et avec les quatre choix conseillés</h2>
<p class="sous">Toutes les lignes d'un membre sont affichées pour la mesure (certaines ne se montrent que quand il y a de quoi). À droite : 1 A, 2 A, 3 A et 4 A.</p>
<div class="deux"><div class="vue"><small>Aujourd'hui</small><img src="${await coupe(AV, "m1-menu-haut", 0, 0, 360, 730)}" alt=""></div><div class="vue"><small>Avec les choix conseillés</small><img src="${await coupe(E(1), "m1-menu-haut", 0, 0, 360, 730)}" alt=""></div></div>`;

  /* ---- 4. Ailleurs que dans le menu. ---- */
  const carteImg = async (d, f, k) => `<img src="${await coupe(d, f, 8, k.haut - 2, 344, k.bas - k.haut + 4)}" alt="" style="width:300px">`;
  const grosPlein = d => `<svg viewBox="0 0 256 256" fill="#DDAE95"><path d="${d}"/></svg>`;
  const kE = n => lire(E(n), "c1-analyser").carte;
  corps += `<h2><small>4. Ailleurs que dans le menu</small>Un même dessin pour deux cartes</h2>
<p class="sous">J'ai relevé tous les pictos du site. Hors du menu, un seul dessin sert à deux choses différentes : les deux fiches et le cavalier, sur « Bibliothèque d'exemples tactiques » (Explorer, depuis le 19/11) et sur « Charger une partie » (Analyser, depuis le 29/11). Les pictos des cartes sont en aplat : les candidats aussi.</p>
<div class="rang">${nom(5, "Charger une partie", "La bibliothèque garde les fiches, qui ont été dessinées pour elle. « Charger une partie » prend un dessin à lui.")}` +
    opt("", "Explorer, aujourd'hui", [], [await carteImg(AV, "c2-explorer", cE)]).replace('<div class="gros"></div>', "") +
    opt("", "Analyser, aujourd'hui", [], [await carteImg(AV, "c1-analyser", cA)]).replace('<div class="gros"></div>', "") + `</div>
<div class="rang">${nom("", "", "").replace(/<i[^>]*><\/i>/, "")}` +
    opt("A", "Feuille et flèche", [grosPlein(CP["file-arrow-down"])], [await carteImg(E(1), "c1-analyser", kE(1))], "", true) +
    opt("B", "Presse-papiers", [grosPlein(CP["clipboard-text"])], [await carteImg(E(2), "c1-analyser", kE(2))]) +
    opt("C", "Bac et flèche", [grosPlein(CP["tray-arrow-down"])], [await carteImg(E(3), "c1-analyser", kE(3))]) + `</div>
<table><tr><th>Relevé de tous les pictos du site</th><th>Résultat</th></tr>` +
    TR("Lignes du menu mesurées dans le navigateur", "22 : 17 au trait, 2 pleines, 2 qui portent des pièces du site, 1 anneau") +
    TR("Même dessin sur deux lignes du menu", "1 : « Mes classes » et « Statistiques »") +
    TR("Dessins de la famille du menu dans tout le site (menu, Mon compte, classes, tournois)", ENCRE.length + " dessins, " + pleinsSite.length + " pleins : « Mon compte », la coupe, et la classe et le club des cartes (normal : une carte est en aplat)") +
    TR("Même dessin, deux sens, hors du menu", "1 : les fiches et le cavalier (question 5)") +
    TR("Vu, pas touché : le globe", "« Langue » dans le menu et « Contre un joueur en ligne » sur sa carte. Ton choix du 22/11.") +
    TR("Vu, pas touché : le téléphone", "« Installer l'application » (menu), « Ajouter un appareil » (Mon compte) et l'écran « tourne ton téléphone ». C'est un téléphone les trois fois.") +
    TR("Vu, pas touché : la flèche ronde", "« Tes parties » (carte d'Analyser) et « Réinitialiser ma progression » (menu) : deux dessins différents, mais voisins.") +
    TR("Les candidats", "tous au trait, aucun n'est déjà le dessin d'une autre ligne ; aucun dessin en double dans les quatre essais") + `</table>
<p class="note">Rien n'est codé. Les dessins viennent de Phosphor (licence MIT), la famille déjà utilisée par le menu. Le relief reste réservé aux médailles, l'éléphant ne bouge pas.</p>`;
  await planche("34-pictos-avant-propositions", "Les pictos du menu : avant, propositions", "Le point qui restait de ta liste de cohérence du 2/12 : des pictos pleins parmi des pictos au trait, et le même dessin utilisé deux fois. Mesuré sur le site construit, puis des dessins candidats pour chaque ligne.", ins(corps), path.join(__dirname, "planches"), STYLE);
})().catch(e => { console.error(e); process.exit(1); });
