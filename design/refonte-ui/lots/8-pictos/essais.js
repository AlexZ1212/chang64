/* Refonte UI, lot 8 « pictos » : ecrit les fichiers d'essai (essai-1.json ...)
   lus par scenes.js (PICTOS_ESSAI). Chaque essai pose des dessins candidats
   sur le site construit, sans le toucher.
     node design/refonte-ui/lots/8-pictos/essais.js */
const fs = require("fs"), path = require("path");
const C = require("./candidats.json"), P = require("./candidats-pleins.json"), T = require("./pieces-trait.json");
const L = { compte: "#menuTiroir [data-vue-compte] svg.tiroir-ico", joueurs: "#menuTiroir [data-vue-joueurs] svg.tiroir-ico", classes: "#menuClassesLigne svg.tiroir-ico",
  tournois: "#menuTournoisLigne svg.tiroir-ico", stats: '#menuTiroir [data-vue="stats"] svg.tiroir-ico', charger: "#anaCarteChargerPicto svg",
  duels: "#menuTiroir [data-vue-defis-membres] svg.tiroir-ico", cours: "#menuCorrLigne svg.tiroir-ico" };
const ESSAIS = {
  /* 1 : le choix conseille. */
  1: { compte: C.user, joueurs: C.ranking, tournois: C.trophy, classes: C["graduation-cap"], stats: C["chart-line-up"], charger: P["file-arrow-down"] },
  2: { compte: C.user, joueurs: C.trophy, classes: C.chalkboard, stats: C["chart-pie-slice"], charger: P["clipboard-text"] },
  3: { compte: C.user, joueurs: C.crown, tournois: C.trophy, classes: C["users-three"], stats: C["chart-line"], charger: P["tray-arrow-down"] },
  4: { compte: C.user, joueurs: C.trophy, classes: C.student, stats: C["trend-up"] },
  /* 5 a 8 : « Duels entre membres » (retour d'Alexandre du 7/12, « ne me convient pas ») et sa voisine
     « Parties en cours », l'autre ligne aux pieces pleines. Poses sur le site d'apres le lot. */
  5: { duels: T.cavalier, cours: C.hourglass },
  6: { duels: T.deuxCavaliers, cours: T.deuxPions },
  7: { duels: C.sword, cours: C["envelope-simple"] },
  8: { duels: C.horse }
};
for (const [n, e] of Object.entries(ESSAIS)) {
  for (const [k, d] of Object.entries(e)) if (!d) throw new Error("essai " + n + " : pas de dessin pour " + k);
  fs.writeFileSync(path.join(__dirname, "essai-" + n + ".json"), JSON.stringify(Object.entries(e).map(([k, d]) => [L[k], d])) + "\n");
}
console.log(Object.keys(ESSAIS).length + " essais");
