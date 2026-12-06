/* Refonte UI, passe 2 (2026-12-06) : monte une planche (une page HTML aux
   polices du site) et la capture dans le Chrome sans fenetre, a 2 pixels par
   point. Outil de maquette, ne touche a rien du site. */
const fs = require("fs"), path = require("path"), url = require("url");
const RACINE = path.join(__dirname, "..", "..", "..", "..");
const { ouvrir } = require(path.join(RACINE, "src", "tests", "outils", "chrome_sans_fenetre.js"));
const sharp = require("sharp");
const F = n => url.pathToFileURL(path.join(RACINE, "src", "site", "fonts", n)).href;
const STYLE = `
@font-face{font-family:'Source Serif 4';font-weight:600;src:url(${F("source-serif-4-v14-latin-600.woff2")}) format('woff2')}
@font-face{font-family:'Archivo';font-weight:400;src:url(${F("archivo-v25-latin-400.woff2")}) format('woff2')}
@font-face{font-family:'Archivo';font-weight:500;src:url(${F("archivo-v25-latin-500.woff2")}) format('woff2')}
@font-face{font-family:'Archivo';font-weight:600;src:url(${F("archivo-v25-latin-600.woff2")}) format('woff2')}
@font-face{font-family:'JetBrains Mono';font-weight:500;src:url(${F("jetbrains-mono-v24-latin-500.woff2")}) format('woff2')}
*{box-sizing:border-box}
html,body{margin:0;background:#0F1414;color:#EAECEA;font:400 15px/1.45 Archivo,Arial,sans-serif}
body{padding:28px 28px 36px;width:max-content}
h1{font:600 30px/1.15 'Source Serif 4',Georgia,serif;margin:0 0 6px}
.num{display:inline-block;margin:0 0 10px;padding:3px 10px;border-radius:6px;background:#DDAE95;color:#1c130e;font:600 14px Archivo;letter-spacing:.04em;text-transform:uppercase}
.intro{color:#96A5A5;max-width:880px;margin:0 0 22px;font-size:15.5px}
.intro b{color:#EAECEA;font-weight:600}
.rang{display:flex;gap:18px;align-items:flex-start;padding:16px 0;border-top:1px solid rgba(234,236,234,.12)}
.rang:first-of-type{border-top:0}
.nom{width:190px;flex:none}
.nom .lettre{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:6px;background:#DDAE95;color:#1c130e;font:600 18px Archivo;margin-bottom:8px}
.nom .lettre.gris{background:#212A2B;color:#96A5A5;border:1px solid rgba(234,236,234,.12)}
.nom b{display:block;font:600 17px/1.25 Archivo;margin-bottom:4px}
.nom span{display:block;color:#96A5A5;font-size:13.5px;line-height:1.4}
.vue{flex:none}
.vue img{display:block;width:360px;border-radius:4px;outline:1px solid rgba(234,236,234,.14)}
.vue small,.tete small{display:block;color:#96A5A5;font-size:12.5px;margin:0 0 6px;letter-spacing:.04em;text-transform:uppercase}
.med{display:flex;align-items:flex-end;gap:10px}
.note{color:#96A5A5;font-size:13.5px;margin-top:18px;max-width:880px}
`;
/* Recadre une capture du banc (2 pixels par point) : y et h en points. */
async function coupe(src, dest, y, h) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const m = await sharp(src).metadata();
  const top = Math.max(0, Math.min(Math.round(y * 2), m.height - 2)), haut = Math.min(Math.round(h * 2), m.height - top);
  await sharp(src).extract({ left: 0, top, width: m.width, height: haut }).toFile(dest);
  return url.pathToFileURL(dest).href;
}
async function planche(nom, titre, intro, corps, dossier, styleEnPlus) {
  fs.mkdirSync(dossier, { recursive: true });
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${STYLE}${styleEnPlus || ""}</style></head><body>${/^[0-9]+-/.test(nom) ? `<p class="num">Planche ${parseInt(nom, 10)}</p>` : ""}<h1>${titre}</h1><p class="intro">${intro}</p>${corps}</body></html>`;
  const f = path.join(dossier, nom + ".html"); fs.writeFileSync(f, html);
  const c = await ouvrir({ largeur: 1000, hauteur: 900, echelle: 2 });
  try {
    await c.aller(url.pathToFileURL(f).href);
    await c.js(`document.fonts.ready.then(()=>1)`);
    await new Promise(r => setTimeout(r, 400));
    const d = JSON.parse(await c.js(`JSON.stringify({w:Math.ceil(Math.max(document.body.getBoundingClientRect().width,document.documentElement.scrollWidth)),h:document.body.scrollHeight})`));
    const r = await c.cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: d.w, height: d.h, scale: 1 } });
    const png = path.join(dossier, nom + ".png"); fs.writeFileSync(png, Buffer.from(r.data, "base64"));
    console.log(png, d.w + "x" + d.h);
  } finally { await c.fermer(); }
}
module.exports = { planche, coupe, RACINE };
