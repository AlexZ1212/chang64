/* Ouvre dans jsdom la page d'accueil de l'application dans une langue
   (2026-10-25). Outil partage par les suites, pas une suite lui-meme : il vit
   dans tests/outils/, que run_tests.js ne parcourt pas.

   Depuis le passage a six langues, chaque langue a sa page (/, /fr/, /es/...)
   et changer de langue recharge la page : une suite qui veut verifier
   l'interface en francais ouvre directement /fr/ au lieu de cliquer sur un
   bouton FR dans la page anglaise.

   ouvrir(lang, options) rend une promesse de la fenetre jsdom, apres
   options.attente millisecondes (1500 par defaut). Options :
   - fetch : true pour servir site/... aux fetch() de la page (sinon fetch
     reste en attente, comme hors ligne) ;
   - avant(window) : appele avant l'analyse du HTML ;
   - console : VirtualConsole a utiliser.

   Programme hors de la page (2026-11-28) : la page ne porte plus le
   programme, elle le charge depuis /prog/ (programme_build.js), et jsdom ne
   charge pas les scripts externes. lire(chemin) rend donc le HTML d'une page
   du site avec le programme recolle dans son bloc en ligne, comme il l'etait
   avant ; ouvrir() passe par lui. Sur une page sans programme (ouvertures,
   glossaire...), lire() rend le fichier tel quel. Les tests qui lisent une
   page d'accueil pour la donner a jsdom passent par lire(). Ceux qui
   controlent la page telle qu'elle est servie (CSP, poids) la lisent
   directement. fichierProg(nom) rend le code d'un fichier de /prog/ par son
   nom sans empreinte (« lecons », « lot-coach », « app-demarrage »...).

   Lots charges a la demande (2026-11-29, etape 1C, lots.js) : la page ne les
   cite pas, la page les fait venir au besoin, ce que jsdom ne sait pas
   faire. lire() les recolle donc a la suite du programme, comme si le joueur
   les avait deja fait venir : les suites qui verifient le coach le trouvent
   en place, comme avant. lire(chemin, { sansLots: true }) rend la page d'une
   premiere visite, sans eux (tests/check_lots.js).

   Textes legaux hors de la page (2026-12-02) : recolles de meme, sauf
   { sansLegaux: true } (tests/check_textes_legaux.js). */
const fs = require("fs"), path = require("path");
const SITE = path.join(__dirname, "..", "..", "site");
const { recoller, recollerLegaux } = require(path.join(__dirname, "..", "..", "programme_build.js"));
function lots() {
  return fs.readdirSync(path.join(SITE, "prog")).filter(f => /^lot-.+\.js$/.test(f)).sort()
    .map(f => fs.readFileSync(path.join(SITE, "prog", f), "utf8"));
}
function lire(chemin, o) {
  const html = recoller(fs.readFileSync(chemin, "utf8"), src => fs.readFileSync(path.join(SITE, src), "utf8"), o && o.sansLots ? [] : lots());
  return o && o.sansLegaux ? html : recollerLegaux(html, src => fs.readFileSync(path.join(SITE, src), "utf8"));
}
function fichierProg(nom) {
  const f = fs.readdirSync(path.join(SITE, "prog")).find(x => x.startsWith(nom + ".") && x.endsWith(".js"));
  if (!f) throw new Error("Aucun fichier /prog/" + nom + ".*.js : relancez node build_site.js");
  return fs.readFileSync(path.join(SITE, "prog", f), "utf8");
}
function ouvrir(lang, o) {
  o = o || {};
  const { JSDOM, VirtualConsole } = require("jsdom");
  const rep = lang === "en" ? "" : lang + "/";
  const html = lire(path.join(SITE, rep, "index.html"), o);
  return new Promise(res => {
    const dom = new JSDOM(html, {
      runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/" + rep,
      virtualConsole: o.console || new VirtualConsole(),
      beforeParse(w) {
        if (o.fetch) w.fetch = u => {
          const p = path.join(SITE, String(u).replace(/^https?:\/\/[^/]+/, "").split("?")[0]);
          return fs.existsSync(p)
            ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) })
            : Promise.resolve({ ok: false, status: 404 });
        };
        else w.fetch = () => new Promise(() => {});
        if (o.avant) o.avant(w);
      }
    });
    setTimeout(() => res(dom.window), o.attente == null ? 1500 : o.attente);
  });
}
/* Execute du code dans la page comme une balise <script> (2026-11-29) : ses
   let et const de premier niveau deviennent globaux, comme pour un lot venu
   par lotCharger(). window.eval() les garderait pour lui. */
function executer(w, code) {
  const s = w.document.createElement("script");
  s.textContent = code;
  w.document.head.appendChild(s);
}
module.exports = { ouvrir, lire, fichierProg, executer, SITE };
