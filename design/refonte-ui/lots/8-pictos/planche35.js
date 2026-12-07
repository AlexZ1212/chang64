/* Refonte UI, lot 8 « pictos » (2026-12-07) : la planche 35, avant et apres.

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/planche35.js

   Lit les releves du banc : captures/lot8-avant (le site avant le lot,
   francais, telephone de 360) et captures/lot8-apres (le site construit avec
   le lot, francais et allemand, 360 et 1280). Verifie avant de dessiner : les
   sept lignes portent le dessin choisi (cinq de la planche 34, deux de la
   planche 36), plus aucun picto plein ni dessin en double dans le menu,
   chaque picto a la meme place qu'avant, la carte
   « Charger une partie » a son dessin dans la meme case, rien d'autre ne
   bouge. S'arrete au premier ecart. */
const fs = require("fs"), path = require("path"), url = require("url");
const sharp = require("sharp");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const { mesure } = require("./encre.js");
const C = require("./candidats.json"), CP = require("./candidats-pleins.json");
const CAP = d => path.join(RACINE, "design", "refonte-ui", "captures", d, "pictos");
const AV = "lot8-avant", AP = "lot8-apres";
const brut = (d, f, v) => JSON.parse(fs.readFileSync(path.join(CAP(d), f + "_" + v + ".json"), "utf8"));
/* Les noms des lignes portent des espaces insecables (poses par le site) : ramenes a des espaces simples. */
const lire = (d, f, v) => { const s = brut(d, f, v).scene || {};
  for (const l of s.lignes || []) l.nom = l.nom.replace(/[  ]/g, " "); if (s.carte) s.carte.nom = s.carte.nom.replace(/[  ]/g, " "); return s; };
/* Recadre une capture (2 pixels par point) : x, y, l, h en points d'ecran. */
async function coupe(d, f, v, x, y, l, h) {
  const src = path.join(CAP(d), f + "_" + v + ".png"), dest = path.join(RACINE, "design", "refonte-ui", "captures", "lot8-coupes", [d, f, v, Math.round(x), Math.round(y), Math.round(l), Math.round(h)].join("-") + ".png");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const m = await sharp(src).metadata(), k = 2, top = Math.max(0, Math.round(y * k)), left = Math.max(0, Math.round(x * k));
  await sharp(src).extract({ left, top, width: Math.min(Math.round(l * k), m.width - left), height: Math.min(Math.round(h * k), m.height - top) }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
const dDe = svg => { const m = [...(svg || "").matchAll(/ d="([^"]+)"/g)]; return m.length === 1 ? m[0][1] : null; };
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?|])/g, " $1").replace(/(\d) (lignes|dessins|pictos|sur|fois|points|mesures|écrans|%)/g, "$1 $2") + "<");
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
.tu.neuf{border-color:#DDAE95}
.tu.neuf i{color:#DDAE95}
.opt{flex:none;background:#171E1F;border:1px solid rgba(234,236,234,.1);border-radius:8px;padding:10px 10px 10px}
.opt.apres{border-color:#DDAE95}
.opt small{display:flex;align-items:center;min-height:22px;color:#96A5A5;font:600 12px Archivo;letter-spacing:.05em;text-transform:uppercase;margin-bottom:8px}
.opt.apres small{color:#DDAE95}
.opt .gros{display:flex;gap:14px;justify-content:center;align-items:center;height:84px}
.opt .gros svg{width:64px;height:64px}
.opt .gros svg.duo{width:93px}
.opt img{display:block;border-radius:4px;margin-top:4px}
.rang{align-items:flex-start}
.nom{width:200px}
.deux{display:flex;gap:26px;align-items:flex-start;flex-wrap:wrap}
.deux .vue small{display:block;color:#96A5A5;font:600 12px Archivo;letter-spacing:.05em;text-transform:uppercase;margin-bottom:8px}
.deux .vue.apres small{color:#DDAE95}
.deux .vue img{display:block;border-radius:6px}
table{border-collapse:collapse;margin:20px 0 8px;font-size:15px}
th{font:600 12.5px Archivo;letter-spacing:.06em;text-transform:uppercase;color:#96A5A5;text-align:left;padding:8px 26px 8px 0;border-bottom:1px solid rgba(234,236,234,.22)}
td{padding:9px 26px 9px 0;border-bottom:1px solid rgba(234,236,234,.1);vertical-align:top;max-width:560px}
td.ou{color:#96A5A5;max-width:400px}
td b{font-weight:600;color:#DDAE95}
`;
const nom = (n, titre, texte) => `<div class="nom"><i class="lettre" style="font-style:normal">${n}</i><b>${titre}</b><span>${texte}</span></div>`;
const TR = (a, ...c) => `<tr><td class="ou">${a}</td>${c.map(x => `<td>${x}</td>`).join("")}</tr>`;
/* Le dessin d'une ligne, tel que la page l'a (pieces du site et anneau compris). */
const telQuel = l => l.svg.replace(/^<svg /, `<svg style="color:#DDAE95;--oeil:#171E1F;--obj:#DDAE95" `).replace(/ id="[^"]*"/g, "").replace('class="tiroir-ico duo"', 'class="duo"');
const fr = n => String(n).replace(".", ",");

(async () => {
  const ecarts = [];
  const VUES = ["fr_360", "fr_1280", "de_360", "de_1280"];
  const CHOIX = { "Mon compte": "user", "Meilleurs joueurs": "ranking", "Mes classes": "graduation-cap", "Mes tournois": "trophy", "Statistiques": "chart-line-up", "Parties en cours": "hourglass", "Duels entre membres": "lightning" };

  /* ---- Avant : le menu du site avant le lot. ---- */
  const avM = lire(AV, "m1-menu-haut", "fr_360").lignes || [], avV = lire(AV, "m3-menu-visiteur", "fr_360").lignes || [];
  /* ---- Apres, francais, telephone : les 22 lignes. ---- */
  const apM = lire(AP, "m1-menu-haut", "fr_360").lignes || [], apV = lire(AP, "m3-menu-visiteur", "fr_360").lignes || [];
  const lignes = [...apM]; for (const l of apV) if (!lignes.some(x => x.nom === l.nom)) lignes.splice(1, 0, l);
  if (apM.length !== 21 || apV.length !== 17 || lignes.length !== 22) ecarts.push("lignes : " + apM.length + " membre, " + apV.length + " visiteur, " + lignes.length + " en tout");
  for (const l of lignes) {
    if (l.boite === "0 0 256 256") { const d = dDe(l.svg); if (!d) { ecarts.push(l.nom + " : pas de trace"); continue; } l.d = d; const m = await mesure(d); l.encre = m.encre; l.coeur = m.coeur; l.sorte = m.coeur > 12 ? "plein" : "trait"; }
    else if (/^-24 /.test(l.boite)) l.sorte = "pieces"; else if (l.boite === "0 0 36 36") l.sorte = "anneau"; else ecarts.push(l.nom + " : boite " + l.boite);
  }
  const de = s => lignes.filter(l => l.sorte === s).map(l => l.nom);
  if (de("plein").length) ecarts.push("encore pleins : " + de("plein").join());
  if (de("trait").length !== 21) ecarts.push("au trait : " + de("trait").length);
  if (de("pieces").length || de("anneau").join() !== "Objectif du jour") ecarts.push("exceptions : " + de("pieces").join() + " | " + de("anneau").join());
  const parD = {}; for (const l of lignes) if (l.d) (parD[l.d] = parD[l.d] || []).push(l.nom);
  const doubles = Object.values(parD).filter(x => x.length > 1);
  if (doubles.length) ecarts.push("doubles : " + JSON.stringify(doubles));
  const L = (lst, n) => lst.find(l => l.nom === n) || (ecarts.push("ligne absente : " + n), {});
  for (const [n, c] of Object.entries(CHOIX)) if (L(lignes, n).d !== C[c]) ecarts.push(n + " ne porte pas " + c);
  const coeurMax = Math.max(...lignes.filter(l => l.sorte === "trait").map(l => l.coeur));

  /* ---- Avant / apres, ligne par ligne : meme place, et seules les cinq lignes changent de dessin. ---- */
  let changees = 0, places = 0;
  for (const [av, ap, qui] of [[avM, apM, "membre"], [avV, apV, "visiteur"]]) {
    if (av.length !== ap.length) { ecarts.push(qui + " : " + av.length + " lignes avant, " + ap.length + " apres"); continue; }
    av.forEach((a, i) => { const b = ap[i];
      if (a.nom !== b.nom) ecarts.push(qui + " ligne " + i + " : " + a.nom + " devient " + b.nom);
      const attendu = a.nom === "Duels entre membres" ? [Math.round((a.picto[0] + 4.5) * 10) / 10, a.picto[1], 20, 20] : a.picto;
      if (attendu.join() !== b.picto.join()) ecarts.push(qui + " " + a.nom + " : picto " + a.picto.join() + " devient " + b.picto.join()); else places++;
      const change = a.svg !== b.svg; if (qui === "membre" && change) changees++;
      if (change !== !!CHOIX[a.nom]) ecarts.push(qui + " " + a.nom + (change ? " : dessin change sans raison" : " : dessin pas change")); });
  }
  if (changees !== 7) ecarts.push("lignes changees : " + changees);

  /* ---- Les quatre vues d'apres : memes dessins, pictos de 20, alignes, rien ne deborde. ---- */
  let mesures = 0;
  const SCENES = ["m1-menu-haut", "m2-menu-bas", "m3-menu-visiteur", "c1-analyser", "c2-explorer", "c3-jouer-membre", "c4-resoudre-duel"];
  for (const v of VUES) for (const f of SCENES) {
    const r = brut(AP, f, v), ou = f + " " + v;
    if (r.debordePage) ecarts.push(ou + " : la page deborde de " + r.debordePage);
    if ((r.erreurs || []).length) ecarts.push(ou + " : erreurs " + JSON.stringify(r.erreurs).slice(0, 200));
    if ((r.debordements || []).length || (r.textesCoupes || []).length) ecarts.push(ou + " : debordements " + (r.debordements || []).length + ", textes coupes " + (r.textesCoupes || []).length);
    if (/^m/.test(f)) { const ls = r.scene.lignes || [], ref = f === "m3-menu-visiteur" ? apV : apM;
      if (ls.length !== ref.length) { ecarts.push(ou + " : " + ls.length + " lignes"); continue; }
      if (ls.some(l => /duo/.test(l.classe))) ecarts.push(ou + " : il reste une case large");
      const xs = new Set(ls.map(l => l.picto[0]));
      if (xs.size !== 1) ecarts.push(ou + " : pictos pas alignes " + [...xs].join());
      ls.forEach((l, i) => { if (l.svg !== ref[i].svg) ecarts.push(ou + " : dessin different a la ligne " + i); if (l.picto[3] !== 20 || (!/duo/.test(l.classe) && l.picto[2] !== 20)) ecarts.push(ou + " ligne " + i + " : picto de " + l.picto[2] + " sur " + l.picto[3]); mesures++; }); }
  }

  /* ---- Les cartes. ---- */
  const cA0 = lire(AV, "c1-analyser", "fr_360").carte || {}, cE0 = lire(AV, "c2-explorer", "fr_360").carte || {};
  const cA = lire(AP, "c1-analyser", "fr_360").carte || {}, cE = lire(AP, "c2-explorer", "fr_360").carte || {};
  if (dDe(cA.svg) !== CP["file-arrow-up"]) ecarts.push("Charger une partie ne porte pas la feuille et la fleche vers le haut");
  if (cA.carre.join() !== cA0.carre.join() || cA.haut !== cA0.haut || cA.bas !== cA0.bas) ecarts.push("la carte Charger une partie a bouge : " + cA0.carre.join() + " / " + cA.carre.join());
  if (cE.svg !== cE0.svg || cE.carre.join() !== cE0.carre.join() || cE.haut !== cE0.haut || cE.bas !== cE0.bas) ecarts.push("la carte de la bibliotheque a change");
  if (cA.svg === cE.svg) ecarts.push("les deux cartes ont encore le meme dessin");
  /* La carte du duel et la carte « Contre un ami » gardent leurs pieces. */
  const cD = lire(AP, "c4-resoudre-duel", "fr_360").carte || {};
  if (!/^Duel d'exercices/.test(cD.nom || "") || (cD.svg.match(/scale\(1\.0667\)/g) || []).length !== 2 || !/M213\.85,125\.46/.test(cD.svg)) ecarts.push("la carte du duel ne porte pas deux pions et un eclair");
  /* Le dessin des duels (planche 37, « A, deux pions et un eclair ») : la carte, la fenetre de fin de duel, la medaille. */
  const MED = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));
  const duel = (d, f) => JSON.parse(fs.readFileSync(path.join(RACINE, "design", "refonte-ui", "captures", "lot8-duel-" + d, "duel", f + "_fr_360.json"), "utf8"));
  const dA = { c: duel("avant", "d1-carte"), f: duel("avant", "d2-fenetre"), l: duel("avant", "d3-liste") }, dP = { c: duel("apres", "d1-carte"), f: duel("apres", "d2-fenetre"), l: duel("apres", "d3-liste") };
  for (const k of ["c", "f", "l"]) { if (dP[k].scene.pose || dA[k].scene.pose) ecarts.push("duel " + k + " : une maquette est posee"); if (dP[k].erreurs.length || dP[k].debordePage) ecarts.push("duel " + k + " : erreur ou debordement"); }
  if (dP.c.scene.carte.join() !== dA.c.scene.carte.join() || dP.c.scene.carre.join() !== dA.c.scene.carre.join()) ecarts.push("duel : la carte a bouge");
  if (dP.f.scene.medaille.join() !== dA.f.scene.medaille.join() || dP.l.scene.case.join() !== dA.l.scene.case.join()) ecarts.push("duel : la medaille a bouge");
  if (dP.f.scene.symbole !== MED.duel_gagne[1].length || dP.f.scene.symbole === dA.f.scene.symbole) ecarts.push("duel : la fenetre ne porte pas le nouveau dessin");
  if ((dP.c.scene.svg.match(/<circle cx="22\.5" cy="13\.53" r="5\.53"/g) || []).length !== 2 || !/M213\.85,125\.46/.test(dP.c.scene.svg)) ecarts.push("duel : la carte ne porte pas deux pions et un eclair");
  const medailles = Object.keys(MED).filter(k => Array.isArray(MED[k])), jumelles = medailles.filter(k => MED[k][1] === MED.duel_gagne[1]);
  if (jumelles.length !== 1 || MED.duel_gagne[1] === MED.jeu_blitz[1]) ecarts.push("duel : dessin de medaille en double : " + jumelles.join());
  const coupeDuel = async (d, f, x, y, l, h) => { const src = path.join(RACINE, "design", "refonte-ui", "captures", "lot8-duel-" + d, "duel", f + "_fr_360.png"), dest = path.join(RACINE, "design", "refonte-ui", "captures", "lot8-coupes", ["p35", d, f, Math.round(x), Math.round(y), Math.round(l), Math.round(h)].join("-") + ".png");
    const m = await sharp(src).metadata(), top = Math.max(0, Math.round(y * 2)), left = Math.max(0, Math.round(x * 2));
    await sharp(src).extract({ left, top, width: Math.min(Math.round(l * 2), m.width - left), height: Math.min(Math.round(h * 2), m.height - top) }).toFile(dest); return url.pathToFileURL(dest).href; };
  for (const v of VUES) if (dDe((lire(AP, "c1-analyser", v).carte || {}).svg) !== CP["file-arrow-up"]) ecarts.push("c1 " + v + " : pas le nouveau dessin");
  /* Tout le reste des trois ecrans : la place de chaque element, avant et apres. */
  let fixes = 0;
  for (const f of ["c1-analyser", "c2-explorer", "c3-jouer-membre"]) { const a = brut(AV, f, "fr_360"), b = brut(AP, f, "fr_360");
    const cle = r => (r.elements || []).map(e => e.el + "@" + e.r.join()).join("\n");
    if (cle(a) !== cle(b)) { const x = cle(a).split("\n"), y = cle(b).split("\n"), i = x.findIndex((s, j) => s !== y[j]); ecarts.push(f + " : un element a bouge, " + x[i] + " / " + y[i]); } else fixes += (a.elements || []).length;
    if (a.hauteur !== b.hauteur) ecarts.push(f + " : hauteur " + a.hauteur + " / " + b.hauteur); }
  /* La taille du dessin dans sa case de 48 : 256 points de Phosphor a l'echelle .1875 x 1.026. */
  const boite = await (async () => { const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="1024" height="1024"><rect width="256" height="256" fill="#fff"/><path d="${CP["file-arrow-up"]}"/></svg>`;
    const { data, info } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const k = .1875 * 1.026 / 4; return { l: Math.round((x1 - x0 + 1) * k * 10) / 10, h: Math.round((y1 - y0 + 1) * k * 10) / 10 }; })();
  if (Math.abs(boite.h - 40) > .6) ecarts.push("le dessin de la carte fait " + boite.h + " de haut");
  /* Le poids de la page la plus lourde. */
  const poids = fs.statSync(path.join(RACINE, "src", "site", "de", "index.html")).size;
  if (poids >= 500000) ecarts.push("page allemande : " + poids);
  if (ecarts.length) { console.error("ECARTS (" + ecarts.length + ") : " + ecarts.slice(0, 30).join(" ; ")); process.exit(1); }
  console.log("controles : " + places + " places, " + mesures + " pictos mesures, " + fixes + " elements fixes, coeur max " + coeurMax + ", dessin " + boite.l + " x " + boite.h + ", page de " + poids);

  /* ---- 1. Les cinq lignes. ---- */
  const y = (lst, n) => L(lst, n).picto[1];
  const ligne = async (d, n, combien) => `<img src="${await coupe(d, "m1-menu-haut", "fr_360", 48, y(d === AV ? avM : apM, n) - 13, 304, 46 * (combien || 1))}" alt="" style="width:304px">`;
  const opt = (apres, dessins, images) => `<div class="opt${apres ? " apres" : ""}"><small>${apres ? "Après" : "Avant"}</small><div class="gros">${dessins.join("")}</div>${images.join("")}</div>`;
  const paire = async (n, titre, texte, noms, de1, combien) => `<div class="rang">${nom(n, titre, texte)}` +
    opt(false, noms.map(x => telQuel(L(avM, x))), [await ligne(AV, de1, combien)]) + opt(true, noms.map(x => telQuel(L(apM, x))), [await ligne(AP, de1, combien)]) + `</div>`;
  let corps = `<h2><small>1. Tes choix des planches 34 et 36, sur le site construit</small>Les lignes du menu, avant et après</h2>
<p class="sous">Sous chaque dessin, la vraie ligne du menu, téléphone de 360. Les lignes n'ont pas bougé d'un point : seul le dessin change.</p>`;
  corps += await paire(1, "Mon compte", "Le même bonhomme, au trait comme les autres lignes.", ["Mon compte"], "Mon compte");
  corps += `<div class="rang">${nom(2, "Meilleurs joueurs et Mes tournois", "On a échangé : le podium pour le classement, la coupe pour les tournois, au trait. La coupe veut dire « tournoi » partout.")}` +
    opt(false, [telQuel(L(avM, "Meilleurs joueurs")), telQuel(L(avM, "Mes tournois"))], [await ligne(AV, "Meilleurs joueurs"), await ligne(AV, "Mes tournois")]) +
    opt(true, [telQuel(L(apM, "Meilleurs joueurs")), telQuel(L(apM, "Mes tournois"))], [await ligne(AP, "Meilleurs joueurs"), await ligne(AP, "Mes tournois")]) + `</div>`;
  corps += await paire(3, "Mes classes", "La toque, à la place de l'histogramme de « Statistiques ». Montrée sous « Ma classe », sa voisine.", ["Mes classes"], "Ma classe", 2);
  corps += await paire(4, "Statistiques", "La courbe qui monte. Montrée entre ses deux voisines.", ["Statistiques"], "Défis de la semaine", 3);
  corps += await paire(5, "Parties en cours", "Le sablier (planche 36) à la place des deux pions pleins. Montrée sous « Mes amis ».", ["Parties en cours"], "Mes amis", 2);
  corps += await paire(6, "Duels entre membres", "L'éclair, ton idée, à la place des deux petits cavaliers. Le picto rentre dans la colonne des autres.", ["Duels entre membres"], "Duels entre membres", 2);

  /* ---- 2. Le menu entier. ---- */
  corps += `<h2><small>2. Le menu d'un membre</small>Avant, après, et après sur ordinateur et en allemand</h2>
<p class="sous">Toutes les lignes d'un membre sont affichées pour la mesure (certaines ne se montrent que quand il y a de quoi). Le bas du menu n'a aucune ligne changée.</p>
<div class="deux"><div class="vue"><small>Avant | téléphone de 360</small><img src="${await coupe(AV, "m1-menu-haut", "fr_360", 0, 0, 360, 730)}" alt="" style="width:360px"></div>
<div class="vue apres"><small>Après | téléphone de 360</small><img src="${await coupe(AP, "m1-menu-haut", "fr_360", 0, 0, 360, 730)}" alt="" style="width:360px"></div>
<div class="vue apres"><small>Après | ordinateur de 1280, le volet du menu</small><img src="${await coupe(AP, "m1-menu-haut", "fr_1280", 920, 0, 360, 730)}" alt="" style="width:360px"></div>
<div class="vue apres"><small>Après | allemand, téléphone de 360</small><img src="${await coupe(AP, "m1-menu-haut", "de_360", 0, 0, 360, 730)}" alt="" style="width:360px"></div></div>`;

  /* ---- 3. Les 22 lignes en grand. ---- */
  let grille = "", rub = "";
  for (const l of lignes) { if (l.rubrique !== rub) { rub = l.rubrique; grille += `<p class="rub">${rub}</p>`; }
    grille += `<div class="tu${CHOIX[l.nom] ? " neuf" : ""}">${telQuel(l)}<b>${l.nom}</b><i>${CHOIX[l.nom] ? "nouveau, au trait" : { trait: "au trait", pieces: "pièces du site", anneau: "anneau" }[l.sorte]}</i></div>`; }
  corps += `<h2><small>3. Les 22 lignes, mesurées après</small>21 au trait, plus aucun picto plein, plus aucun dessin en double</h2>
<p class="sous">Chaque dessin est celui que la page affiche, agrandi. La seule ligne qui n'est pas un dessin au trait : l'anneau de « Objectif du jour », qui se remplit, et qui n'a pas bougé.</p>
<div class="grille">${grille}</div>`;

  /* ---- 4. La carte d'Analyser. ---- */
  const carteImg = async (d, f, v, k, l) => `<img src="${await coupe(d, f, v, 8, k.haut - 2, 344, k.bas - k.haut + 4)}" alt="" style="width:${l || 344}px">`;
  const k1280 = lire(AP, "c1-analyser", "fr_1280").carte, kDe = lire(AP, "c1-analyser", "de_360").carte;
  /* Sur ordinateur, les trois cartes du haut d'Analyser sont cote a cote : toute la rangee. */
  const rangee = brut(AP, "c1-analyser", "fr_1280").elements.filter(e => /^#anaCarte(Parties|Charger|Editeur)$/.test(e.el)).map(e => e.r);
  const gx = Math.min(...rangee.map(r => r[0])), dx = Math.max(...rangee.map(r => r[0] + r[2])), hy = Math.min(...rangee.map(r => r[1])), by = Math.max(...rangee.map(r => r[1] + r[3]));
  if (rangee.length !== 3) { console.error("rangee d'Analyser : " + rangee.length + " cartes"); process.exit(1); }
  corps += `<h2><small>4. Dans Analyser</small>« Charger une partie » a son propre dessin</h2>
<p class="sous">Une feuille et une flèche vers le haut, comme tu l'as demandé (« flèche vers le haut car on charge une partie »). En aplat, comme tous les pictos de carte. La bibliothèque d'Explorer garde ses fiches et son cavalier.</p>
<div class="rang">${nom(7, "Charger une partie", "La carte n'a pas bougé : même case de 56, même hauteur. Le dessin fait " + fr(boite.h) + " de haut dans sa case de 48, comme le stylo de la carte voisine.")}` +
    `<div class="opt"><small>Avant</small>${await carteImg(AV, "c1-analyser", "fr_360", cA0)}</div><div class="opt apres"><small>Après</small>${await carteImg(AP, "c1-analyser", "fr_360", cA)}</div><div class="opt apres"><small>Après | allemand</small>${await carteImg(AP, "c1-analyser", "de_360", kDe)}</div></div>
<div class="rang">${nom("", "Sur ordinateur", "Les trois cartes du haut d'Analyser, à 1280 : trois dessins différents.").replace(/<i[^>]*><\/i>/, "")}` +
    `<div class="opt apres"><small>Après | ordinateur de 1280</small><img src="${await coupe(AP, "c1-analyser", "fr_1280", gx - 8, hy - 8, dx - gx + 16, by - hy + 16)}" alt="" style="width:900px"></div></div>
<div class="rang">${nom("", "Explorer", "La bibliothèque d'exemples tactiques : rien n'a changé.").replace(/<i[^>]*><\/i>/, "")}` +
    `<div class="opt"><small>Avant</small>${await carteImg(AV, "c2-explorer", "fr_360", cE0)}</div><div class="opt apres"><small>Après</small>${await carteImg(AP, "c2-explorer", "fr_360", cE)}</div></div>`;

  /* ---- 5. Le dessin des duels. ---- */
  { const C4 = dA.c.scene.carte, Md = dA.f.scene.medaille, Kc = dA.l.scene.case;
    const colonne = async (d, apres) => `<div class="opt${apres ? " apres" : ""}" style="width:324px;box-sizing:content-box"><small>${apres ? "Après" : "Avant"}</small>
<img src="${await coupeDuel(d, "d1-carte", C4[0] - 2, C4[1] - 2, C4[2] + 4, C4[3] + 4)}" alt="" style="width:324px">
<img src="${await coupeDuel(d, "d2-fenetre", 18, Md[1] - 22, 324, 190)}" alt="" style="width:324px;margin-top:10px">
<img src="${await coupeDuel(d, "d3-liste", 52, Kc[1] - 12, 300, 112)}" alt="" style="width:300px;margin:10px auto 0"></div>`;
    corps += `<h2><small>5. Le dessin des duels, hors du menu</small>Deux pions et un éclair, à la place des deux cavaliers</h2>
<p class="sous">Ton choix de la planche 37. La carte « Duel d'exercices » de Résoudre, la fenêtre de fin de duel et la médaille « Touché ! » portent le même dessin, comme avant. Un ami, c'est deux pions ; un duel, deux pions et un éclair. L'éclair seul reste le dessin de la médaille « Éclair » du blitz.</p>
<div class="rang">${nom(8, "Le dessin des duels", "Aucun élément n'a bougé : même carte, même médaille, à la même place. Dessin unique parmi les " + medailles.length + " médailles.")}` + await colonne("avant", false) + await colonne("apres", true) + `</div>`; }

  /* ---- 6. Les mesures. ---- */
  corps += `<h2><small>6. Ce que j'ai mesuré</small>Sur le site construit, français et allemand, 360 et 1280</h2>
<table><tr><th>Contrôle</th><th>Avant</th><th>Après</th></tr>` +
    TR("Lignes du menu au trait", "17 sur 22", "<b>21 sur 22</b> (l'autre : l'anneau de « Objectif du jour »)") +
    TR("Pictos pleins dans le menu", "4 : « Mon compte », « Meilleurs joueurs », et les pièces de « Parties en cours » et de « Duels entre membres »", "<b>0</b>") +
    TR("Même dessin sur deux lignes", "1 : « Mes classes » et « Statistiques »", "<b>0</b>") +
    TR("Sens de la coupe", "« Meilleurs joueurs » dans le menu, le tournoi sur sa carte", "<b>le tournoi partout</b> : au trait dans le menu, en aplat sur la carte et dans l'arène") +
    TR("Place des pictos du menu (membre et visiteur, 360)", "", places + " pictos sur " + places + " à la place attendue, au point près (celui des duels, large de 29, rentre dans la colonne)") +
    TR("Taille et alignement des pictos (4 vues, 3 états du menu)", "les deux cavaliers débordaient de 4,5 points de chaque côté", mesures + " mesures : tous de 20 sur 20, tous alignés") +
    TR("Dessin des duels (carte, fenêtre de fin de duel, médaille « Touché ! »)", "deux cavaliers face à face", "<b>deux pions et un éclair</b>, dans les mêmes cases ; aucune autre médaille n'a ce dessin") +
    TR("Carte « Contre un ami », carré des parties en attente", "", "inchangés : ils gardent les deux pions") +
    TR("Même dessin, deux sens, hors du menu", "1 : les fiches et le cavalier", "<b>0</b>") +
    TR("Carte « Charger une partie »", "case de 56 en " + cA0.carre.slice(0, 2).map(fr).join(" ; "), "case de 56 en " + cA.carre.slice(0, 2).map(fr).join(" ; ") + ", dessin de " + fr(boite.l) + " sur " + fr(boite.h)) +
    TR("Le reste des écrans Analyser, Explorer et Jouer (360)", "", fixes + " éléments, aucun n'a bougé") +
    TR("Débordement à 360 et à 1280, textes coupés, erreurs", "", "aucun, sur " + VUES.length * SCENES.length + " écrans") +
    TR("Poids de la page la plus lourde (allemand)", "491 648", String(poids).replace(/(\d)(?=(\d{3})+$)/g, "$1 ") + " (limite : 500 000)") + `</table>
<p class="note">Rien n'est publié. Les dessins viennent de Phosphor (licence MIT), la famille que le menu utilisait déjà. Le relief reste réservé aux médailles, l'éléphant ne bouge pas. Une ligne dans Nouveautés, dans les 10 langues.</p>`;
  await planche("35-pictos-apres", "Les pictos du menu : avant, après", "Tes réponses aux planches 34, 36 et 37, codées et mesurées sur le site construit : « Mon compte » au trait, le podium et la coupe échangés, la toque, la courbe qui monte, le sablier, l'éclair, la feuille avec sa flèche vers le haut pour « Charger une partie », et le dessin des duels (planche 37) : deux pions et un éclair.", ins(corps), path.join(__dirname, "planches"), STYLE);
})().catch(e => { console.error(e); process.exit(1); });
