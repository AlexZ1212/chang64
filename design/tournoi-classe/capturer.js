/* Captures de la maquette du tournoi de classe (2026-12-01).
   Usage : node design/tournoi-classe/capturer.js <dossier de sortie> [port] [ecran...]
   Le site construit doit etre servi (node src/serveur_local.js 8094).
   Chaque ecran est pris a 360 px (telephone) et a 1280 px (ordinateur). */
const fs = require("fs"), path = require("path");
const { ouvrir } = require("../../src/tests/outils/chrome_sans_fenetre.js");
const sharp = require("../../src/node_modules/sharp");

(async () => {
  const sortie = process.argv[2], port = process.argv[3] || "8094", seuls = process.argv.slice(4);
  if (!sortie) { console.error("dossier de sortie manquant"); process.exit(1); }
  fs.mkdirSync(sortie, { recursive: true });
  const source = fs.readFileSync(path.join(__dirname, "maquette.js"), "utf8");
  for (const [nom, l, h, echelle] of [["360", 360, 740, 2], ["ordinateur", 1280, 800, 1]]) {
    const c = await ouvrir({ largeur: l, hauteur: h, echelle });
    await c.cdp("Emulation.setLocaleOverride", { locale: "fr-FR" });
    await c.aller("http://localhost:" + port + "/fr/");
    await c.attendre(1500);
    await c.js(source + "; 1");
    const ecrans = await c.js("MTC.ecrans");
    let n = 0;
    for (const e of ecrans) {
      n++;
      if (seuls.length && !seuls.includes(e)) continue;
      try {
        await c.js("MTC.voir(" + JSON.stringify(e) + ")");
        await c.attendre(700);
        const png = path.join(sortie, "tmp.png");
        await c.capture(png);
        await sharp(png).jpeg({ quality: 86 }).toFile(path.join(sortie, String(n).padStart(2, "0") + "-" + e + "-" + nom + ".jpg"));
        fs.unlinkSync(png);
        console.log(nom, e, "ok");
      } catch (x) { console.log(nom, e, "ECHEC", x.message.slice(0, 300)); }
    }
    await c.fermer();
  }
})();
