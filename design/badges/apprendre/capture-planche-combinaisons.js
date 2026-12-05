/* Capture de la planche des medailles a 360 px : node capture-planche-combinaisons.js [hauteur] */
const path = require("path"), { ouvrir } = require(path.join(__dirname, "..", "..", "..", "src", "tests", "outils", "chrome_sans_fenetre.js"));
(async () => {
  const b = await ouvrir({ largeur: 360, hauteur: +(process.argv[2] || 1000) });
  await b.aller("file:///" + path.resolve(__dirname, "planche-combinaisons.html").split(path.sep).join("/"));
  await b.js("new Promise(r=>setTimeout(r,500))");
  await b.capture(path.join(__dirname, "planche-combinaisons-360.png")); await b.fermer(); process.exit(0);
})();
