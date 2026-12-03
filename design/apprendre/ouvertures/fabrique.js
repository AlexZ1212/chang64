/* Ecrit src/chemin/{blancs,noirs}.json depuis textes.js (francais a relire par
   Alexandre), releve.json (Stockfish, profondeur 20) et anglais.js, et ajoute la
   section 5 a plan.json. Les traductions deja dans ces fichiers sont gardees tant
   que le francais n'a pas change. Les noms des ouvertures sous le boss viennent
   des pages du site construit. Usage : node design/apprendre/ouvertures/fabrique.js */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "src"), CH = path.join(SRC, "chemin");
const { Game } = require(path.join(SRC, "engine.js")), { LANGUES } = require(path.join(SRC, "langues", "registre.js"));
const D = require("./textes.js"), EN = require("./anglais.js"), R = require("./releve.json");
const LG = ["en", "fr", "es", "pt", "de", "ru", "it", "tr", "pl", "id"], garde = {};
const lire = o => { if (!o || typeof o !== "object") return; if (typeof o.fr === "string") { garde[o.fr] = o; return; } for (const k in o) lire(o[k]); };
for (const c of D.chapitres) { const f = path.join(CH, c.id + ".json"); if (fs.existsSync(f)) lire(JSON.parse(fs.readFileSync(f, "utf8"))); }
const P = JSON.parse(fs.readFileSync(path.join(CH, "plan.json"), "utf8"));
lire(P.sections.find(s => s.id === D.section.id));
/* Les 8 autres langues : langues/<code>.txt, une ligne par texte, dans l'ordre
   d'anglais.js. Memes cases citees que le francais, sinon on s'arrete. */
const CLES = Object.keys(EN), AUTRES = {}, cases = x => (x.match(/(?<![A-Za-z])[a-h][1-8](?!\d)/g) || []).sort().join();
for (const k of CLES) if (cases(k) !== cases(EN[k])) throw new Error("en : cases [" + cases(EN[k]) + "] au lieu de [" + cases(k) + "] : " + EN[k]);
for (const l of LG.slice(2)) {
  const f = path.join(__dirname, "langues", l + ".txt");
  if (!fs.existsSync(f)) continue;
  const L = fs.readFileSync(f, "utf8").replace(/\r/g, "").trim().split("\n");
  if (L.length !== CLES.length) throw new Error(l + " : " + L.length + " textes au lieu de " + CLES.length);
  CLES.forEach((k, i) => { if (cases(k) !== cases(L[i])) throw new Error(l + " " + (i + 1) + " : cases [" + cases(L[i]) + "] au lieu de [" + cases(k) + "] : " + L[i]); (AUTRES[k] = AUTRES[k] || {})[l] = L[i].trim(); });
}
const vus = new Set(), manque = [];
const T = fr => {
  if (!EN[fr]) { if (!manque.includes(fr)) manque.push(fr); return { en: fr, fr }; }
  vus.add(fr);
  const o = Object.assign({}, garde[fr], AUTRES[fr], { en: EN[fr], fr }), r = {};
  for (const l of LG) if (o[l]) r[l] = o[l];
  return r;
};
/* Le nom d'une ouverture : le titre de sa page, langue par langue. */
const SLUGS = {};
for (const l of LANGUES) SLUGS[l.code] = JSON.parse(/"ouvertures":(\{[^}]*\})/.exec(fs.readFileSync(path.join(SRC, "site", l.accueil.replace(/^\//, ""), "index.html"), "utf8"))[1]);
const nom = fam => {
  const r = {};
  for (const c of LG) {
    const l = LANGUES.find(x => x.code === c);
    r[c] = /<h1[^>]*>([^<]*)/.exec(fs.readFileSync(path.join(SRC, "site", l.dirs.openings, SLUGS[c][fam] + ".html"), "utf8"))[1].replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, "&").trim();
  }
  return r;
};
const san = x => x.replace(/[+#!?]/g, "");
const fenDe = l => { const g = new Game(); for (const s of l.split(/\s+/).filter(Boolean)) g.makeMove(g.moves().find(x => san(g.san(x)) === san(s))); return g.fen(); };
const fichiers = [];
for (const c of D.chapitres) {
  const o = { id: c.id };
  if (c.boss.noir) o.noir = true;
  o.titre = T(c.titre); o.desc = T(c.desc);
  o.etapes = c.etapes.map(e => ({ titre: T(e.titre), intro: T(e.intro), exos: e.exos.map(x => {
    const r = { fen: fenDe(x.ligne), sol: x.sol }, L = R[x.ref].coups;
    if (x.aussi) { r.aussi = x.aussi; r.fautes = L.filter(y => y.cp <= L[0].cp - 150).map(y => y.u).sort(); }
    if (x.controle) r.controle = x.controle;
    r.consigne = T(x.consigne);
    if (x.faux) r.faux = Object.fromEntries(Object.entries(x.faux).map(([u, v]) => [u, T(v)]));
    if (x.idee) r.idee = T(x.idee);
    if (x.mieux) r.mieux = T(x.mieux);
    r.apres = T(x.apres);
    if (x.suite) { r.suite = x.suite; r.controleSuite = true; }
    return r;
  }) }));
  o.liens = c.liens.map(f => ({ famille: f, titre: nom(f) }));
  o.boss = { fen: fenDe(c.boss.ligne), niveau: c.boss.niveau, titre: T(c.boss.titre), intro: T(c.boss.intro), gagne: T(c.boss.gagne) };
  fichiers.push(o);
}
const s = { id: D.section.id, de: D.section.de, titre: T(D.section.titre), desc: T(D.section.desc) }, k = P.sections.findIndex(x => x.id === s.id);
if (manque.length) { console.log(manque.map(x => JSON.stringify(x) + ": \"\",").join("\n")); console.log(manque.length + " textes sans anglais"); process.exit(1); }
for (const o of fichiers) { fs.writeFileSync(path.join(CH, o.id + ".json"), JSON.stringify(o, null, 2) + "\n"); if (!P.chapitres.includes(o.id)) P.chapitres.push(o.id); }
if (k < 0) P.sections.push(s); else P.sections[k] = s;
P.aVenir = { en: "Coming next: defending and saving.", fr: "À venir : défendre et sauver.", es: "Próximamente: defender y salvar.", pt: "Em breve: defender e salvar.", de: "Demnächst: verteidigen und retten.", ru: "Скоро: защита и спасение.", it: "In arrivo: difendere e salvare.", tr: "Yakında: savunma ve kurtarma.", pl: "Wkrótce: obrona i ratunek.", id: "Segera hadir: bertahan dan menyelamatkan." };
fs.writeFileSync(path.join(CH, "plan.json"), JSON.stringify(P, null, 2) + "\n");
console.log(vus.size + " textes ; anglais en trop : " + (Object.keys(EN).filter(f => !vus.has(f)).join(" | ") || "aucun"));
