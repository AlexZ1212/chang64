/* Mesure du rappel de l'exercice du jour a 360 px (2026-12-06), dans un vrai
   navigateur sans fenetre : le vrai code du site construit (src/site), des
   etats forces (sans compte, eteint, allume, bloque, iPhone sans
   l'application, carte, carte iPhone). Dans les 10 langues : rien ne sort de
   l'ecran ni de son bloc, aucun texte coupe, aucun bouton de moins de 44 px,
   aucune ligne qui commence par « : ; ! ? ». Captures en francais.

   Usage (depuis src, apres node build_site.js) :
     node ../design/rappel-jour/mesure_360.js */
const fs = require("fs"), path = require("path"), http = require("http");
const SRC = path.join(__dirname, "..", "..", "src");
const { ouvrir } = require(path.join(SRC, "tests", "outils", "chrome_sans_fenetre.js"));
const { CODES } = require(path.join(SRC, "langues", "registre.js"));
const RACINE = path.join(SRC, "site"), SORTIE = path.join(__dirname, "captures");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const serveur = http.createServer((q, r) => {
  let x = path.join(RACINE, decodeURIComponent(q.url.split("?")[0]));
  if (!x.startsWith(RACINE)) { r.writeHead(403); return r.end(); }
  if (fs.existsSync(x) && fs.statSync(x).isDirectory()) x = path.join(x, "index.html");
  if (!fs.existsSync(x)) { r.writeHead(404); return r.end("404"); }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(x)] || "application/octet-stream" });
  fs.createReadStream(x).pipe(r);
});
const MESURE = `(function(nom, sel){
  const pb = [], racine = document.querySelector(sel), large = document.documentElement.clientWidth;
  if (!racine) return [nom + " : bloc absent"];
  if (document.documentElement.scrollWidth > large + 1) pb.push(nom + " : la page deborde (" + document.documentElement.scrollWidth + ")");
  const cadre = racine.getBoundingClientRect();
  if (!cadre.width || !cadre.height) return [nom + " : invisible"];
  for (const el of [racine, ...racine.querySelectorAll("*")]) {
    if (getComputedStyle(el).display === "none" || el.closest(".hide")) continue;
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    const quoi = el.tagName + " « " + (el.textContent || "").trim().slice(0, 30) + " »";
    if (r.right > large + 0.5 || r.left < -0.5) pb.push(nom + " : sort de l'ecran : " + quoi);
    if (r.right > cadre.right + 0.5) pb.push(nom + " : sort de son bloc : " + quoi);
    if (el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline") pb.push(nom + " : texte coupe : " + quoi);
    if (el.tagName === "BUTTON" && r.height < 43.5) pb.push(nom + " : bouton de " + Math.round(r.height) + " px : " + quoi);
  }
  const marche = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n = marche.nextNode(); n; n = marche.nextNode()) {
    const s = n.textContent;
    for (let i = 1; i < s.length; i++) {
      if (!/[:;!?»]/.test(s[i]) || !/\s/.test(s[i - 1])) continue;
      const r = document.createRange();
      r.setStart(n, i); r.setEnd(n, i + 1); const a = r.getBoundingClientRect();
      r.setStart(n, Math.max(0, i - 2)); r.setEnd(n, Math.max(1, i - 1)); const b = r.getBoundingClientRect();
      if (a.width && b.width && a.top > b.top + 4) pb.push(nom + " : ponctuation en debut de ligne : " + s.slice(Math.max(0, i - 12), i + 1));
    }
  }
  return pb;
})`;
(async () => {
  await new Promise(r => serveur.listen(0, r));
  const base = "http://localhost:" + serveur.address().port;
  const c = await ouvrir({ largeur: 360, hauteur: 740 });
  const defauts = [];
  for (const l of CODES) {
    await c.aller(base + (l === "en" ? "/" : "/" + l + "/"));
    await c.attendre(1800);
    await c.js(`cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 }; notifsServeur = "B" + "A".repeat(86); rjPropose = true; setMode("puzzles", { daily: true }); 1`);
    await c.attendre(900);
    for (const [nom, cas, on] of [["sans-compte", "compte", false], ["eteint", "pret", false], ["allume", "pret", true], ["bloque", "bloque", false], ["iphone", "ios", false]]) {
      await c.js(`rjCas = () => "${cas}"; rjAllume = () => ${on}; rjRendre(); document.getElementById("rjLigne").scrollIntoView({ block: "center" }); 1`);
      await c.attendre(120);
      if (cas === "bloque") await c.js(`document.getElementById("rjAide").open = true; 1`);
      defauts.push(...await c.js(MESURE + `(${JSON.stringify(l + " interrupteur " + nom)}, "#rjLigne")`));
      if (l === "fr") await c.capture(path.join(SORTIE, "interrupteur-" + nom + "-360.png"));
    }
    for (const due of ["pret", "ios"]) {
      await c.js(`rjCas = () => "${due}"; rjAllume = () => false; rjCarteDue = () => "${due}"; document.getElementById("dailyChallengeBlock").classList.remove("hide"); rjCarte(); document.getElementById("rjCarte").scrollIntoView({ block: "center" }); 1`);
      await c.attendre(120);
      defauts.push(...await c.js(MESURE + `(${JSON.stringify(l + " carte " + due)}, "#rjCarte")`));
      if (l === "fr") await c.capture(path.join(SORTIE, "carte-" + due + "-360.png"));
    }
  }
  await c.fermer(); serveur.close();
  console.log(defauts.length ? defauts.join("\n") : "Aucun defaut dans les 10 langues.");
  process.exit(defauts.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
