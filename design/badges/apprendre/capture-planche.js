/* Capture d'une planche de medailles a 360 px : node capture-planche.js <planche.html> <sortie.png> */
const path = require("path"), { ouvrir } = require(path.join(__dirname, "..", "..", "..", "src", "tests", "outils", "chrome_sans_fenetre.js"));
(async () => {
  const b = await ouvrir({ largeur: 360, hauteur: +(process.argv[4] || 900) });
  await b.aller("file:///" + path.resolve(process.argv[2]).split(path.sep).join("/"));
  await b.js("new Promise(r=>setTimeout(r,500))");
  console.log("hauteur", await b.js("document.documentElement.scrollHeight"));
  await b.capture(process.argv[3]); await b.fermer(); process.exit(0);
})();
