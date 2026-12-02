/* Planche de tous les dessins des medailles, en aplat. node pictos.js <sortie.png> */
const path = require("path"), fs = require("fs"), { ouvrir } = require("../../src/tests/outils/chrome_sans_fenetre.js");
const M = require("../../src/badges-medailles.json"), P = require("../../src/pictos_build.js").PICTOS;
const c1 = (k, d) => `<div class=c><span><svg viewBox="-24 -24 48 48">${d}</svg></span><i>${k}</i></div>`;
const h = `<style>body{background:#0f1415;color:#ddb096;font:11px Arial;margin:10px;display:flex;flex-wrap:wrap;gap:6px;--oeil:#262626}.c{width:92px;text-align:center}span{display:inline-block;width:56px;height:56px;background:#262626;border-radius:8px}svg{width:40px;height:40px;margin:8px}i{display:block;font-style:normal;word-break:break-all}</style>` +
  Object.keys(P).map(k => c1("P:" + k, P[k])).join("") + Object.keys(M).map(k => c1(k, M[k][1].replace(/<g data-cale="1" transform="[^"]*">/, "<g>"))).join("");
(async () => { const f = path.join(require("os").tmpdir(), "pictos64.html"); fs.writeFileSync(f, "<!doctype html><meta charset=utf-8>" + h);
  const c = await ouvrir({ largeur: 1600, hauteur: 1900, echelle: 1 }); await c.aller(require("url").pathToFileURL(f).href); await c.attendre(400); await c.capture(process.argv[2]); await c.fermer(); })();
