/* Planche 38 (7/12) : les pictos du menu face aux medailles, apres « attention, pas de doublons ».
   Depuis src/ : node ../design/refonte-ui/lots/8-pictos/planche38.js ../design/refonte-ui/lots/8-pictos/planches/38-doublons-medailles.png */
const fs = require("fs"), sharp = require("sharp");
const T = fs.readFileSync("template.html", "utf8"), M = JSON.parse(fs.readFileSync("badges-medailles.json", "utf8"));
const cat = fs.readFileSync("badges-catalogue.js", "utf8"), nomMed = k => { const i = cat.indexOf('["' + k + '",'); if (i < 0) throw new Error("medaille " + k); return cat.slice(i, cat.indexOf("]", i)).split('","')[3]; };
const ico = []; const re = /<svg class="tiroir-ico"[\s\S]*?<\/svg>/g; let m;
while ((m = re.exec(T))) ico.push({ svg: m[0], nom: T.slice(m.index + m[0].length, m.index + m[0].length + 400).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() });
const picto = en => { const i = ico.find(o => o.nom.startsWith(en)); if (!i) throw new Error(en); return i.svg; };
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const lignes = [
  ["1", "Parties en cours", "Games in progress", ["solved_50", "days_100", "lec_temps"], "Un sablier seul, sur trois médailles. Pas le même sens : le temps qui passe, pas des parties qui t'attendent."],
  ["2", "Mes tournois", "My tournaments", ["days_500"], "La coupe seule, sur « Steinitz » (500 jours de suite). Pas le même sens : ce n'est pas un tournoi."],
  ["3", "Duels entre membres", "Member duels", ["jeu_blitz"], "L'éclair seul. Déjà vu ensemble : tu as choisi de le garder."],
  ["", "Proches, pas pareils", "Statistics", ["em_etabli"], "La courbe de « Arpad Elo » est dans un cadre : on les distingue."],
  ["", "", "Top players", ["mb_top10", "tn_podium"], "Le podium des médailles porte une étoile ou un pion : on les distingue."],
  ["", "", "My tournaments", ["tn_10", "tn_vainqueur"], "La coupe des médailles de tournoi porte un 10 ou une étoile, et c'est le même sens."]
];
let y = 150, c = "";
const F = 'font-family="Arial, sans-serif"';
for (const [num, titre, en, meds, note] of lignes) {
  if (num) c += `<rect x="40" y="${y + 6}" width="30" height="30" rx="5" fill="#e6b297"/><text x="55" y="${y + 28}" text-anchor="middle" ${F} font-size="17" font-weight="bold" fill="#1b1f1f">${num}</text>`;
  else if (titre) c += `<text x="40" y="${y - 14}" ${F} font-size="14" letter-spacing="1" fill="#e6b297">PROCHES, MAIS DIFFÉRENTS</text>`;
  const s = picto(en), vb = s.match(/viewBox="([^"]+)"/)[1], fill = /fill="currentColor"/.test(s.slice(0, 300)) ? "#e6b297" : "none";
  const nomFr = { "Statistics": "Statistiques", "Top players": "Meilleurs joueurs", "My tournaments": "Mes tournois" }[en] || titre;
  c += `<text x="85" y="${y + 28}" ${F} font-size="19" font-weight="bold" fill="#eee">${ech(nomFr)}</text><text x="85" y="${y + 50}" ${F} font-size="13" fill="#999">dans le menu</text>`;
  c += `<rect x="300" y="${y}" width="96" height="96" rx="12" fill="#232a2a" stroke="#3a4444"/><svg x="318" y="${y + 18}" width="60" height="60" viewBox="${vb}" color="#e6b297" fill="${fill}">${s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg>`;
  let x = 440;
  for (const k of meds) {
    const sym = M[k][1].split("var(--oeil)").join("#d8b25a");
    c += `<circle cx="${x + 48}" cy="${y + 48}" r="48" fill="#c9a14a"/><circle cx="${x + 48}" cy="${y + 48}" r="41" fill="#d8b25a"/><svg x="${x + 13}" y="${y + 13}" width="70" height="70" viewBox="-24 -24 48 48" color="#2b2416">${sym}</svg>`;
    c += `<text x="${x + 48}" y="${y + 120}" text-anchor="middle" ${F} font-size="13" fill="#ccc">${ech(nomMed(k))}</text>`;
    x += 140;
  }
  c += `<text x="85" y="${y + 78}" ${F} font-size="13" fill="#bbb">${ech(note.length > 30 ? "" : note)}</text>`;
  const mots = note.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»").replace(/ :/g, "\u00a0:").split(" "), L = []; let l = "";
  for (const w of mots) { if ((l + " " + w).length > 34) { L.push(l); l = w; } else l = l ? l + " " + w : w; }
  L.push(l);
  if (note.length > 30) L.forEach((t, j) => c += `<text x="870" y="${y + 24 + j * 19}" ${F} font-size="14" fill="#bbb">${ech(t)}</text>`);
  y += 165;
}
const H = y + 10;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${H}"><rect width="100%" height="100%" fill="#151a1a"/>
<rect x="40" y="28" width="118" height="26" rx="4" fill="#e6b297"/><text x="99" y="46" text-anchor="middle" ${F} font-size="13" font-weight="bold" fill="#1b1f1f">PLANCHE 38</text>
<text x="40" y="92" ${F} font-size="28" font-weight="bold" fill="#fff">Les pictos du menu face aux 344 médailles</text>
<text x="40" y="122" ${F} font-size="15" fill="#aaa">Dans le menu et sur les cartes : aucun doublon. Avec les médailles : trois dessins qu'on y retrouve seuls, numérotés ici.</text>${c}</svg>`;
sharp(Buffer.from(svg)).png().toFile(process.argv[2]).then(() => console.log("ok"));
