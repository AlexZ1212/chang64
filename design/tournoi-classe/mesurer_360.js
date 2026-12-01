/* Lance mesure_360.js dans les 10 langues, a 360 px, dans un Chrome sans
   fenetre. Usage : node design/tournoi-classe/mesurer_360.js [port] [langue...]
   Le site construit doit etre servi (node src/serveur_local.js 8094). */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("../../src/tests/outils/chrome_sans_fenetre.js");
const PAGES = { en: "/", fr: "/fr/", es: "/es/", pt: "/pt/", de: "/de/", ru: "/ru/", it: "/it/", tr: "/tr/", pl: "/pl/", id: "/id/" };

(async () => {
  const port = process.argv[2] || "8094", seules = process.argv.slice(3);
  const source = fs.readFileSync(path.join(__dirname, "mesure_360.js"), "utf8");
  let total = 0;
  for (const l of Object.keys(PAGES)) {
    if (seules.length && !seules.includes(l)) continue;
    const c = await ouvrir({ largeur: 360, hauteur: 740, echelle: 1 });
    try {
      await c.aller("http://localhost:" + port + PAGES[l]);
      await c.attendre(1500);
      await c.js(source + "; 1");
      const d = await c.js("TCMESURE()");
      total += d.length;
      console.log(l + " : " + d.length + " defaut" + (d.length > 1 ? "s" : ""));
      for (const x of d.slice(0, 25)) console.log("   " + x);
    } catch (e) { total++; console.log(l + " : ECHEC " + e.message.slice(0, 400)); }
    await c.fermer();
  }
  console.log(total ? total + " defauts" : "aucun defaut");
})();
