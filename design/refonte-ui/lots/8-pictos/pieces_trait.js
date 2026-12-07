/* Refonte UI, lot 8 « pictos » (2026-12-07) : les pieces du site dessinees au
   trait, pour les lignes du menu « Duels entre membres » et « Parties en
   cours » (retour d'Alexandre : « Le picto duels entre membre ne me convient
   pas »). Ecrit pieces-trait.json : pour chaque candidat, sa boite et son
   dessin.

     cd src && node -r <pont> ../design/refonte-ui/lots/8-pictos/pieces_trait.js

   Les traces sont ceux du site (PICTOS.defi, PICTOS.ami : le cavalier et le
   pion, avec leurs details). Le trait est regle pour faire a l'ecran la meme
   epaisseur que les pictos du menu : un dessin Phosphor a un trait de 16 dans
   une boite de 256, soit 1,25 point dans un picto de 20. Chaque dessin est
   mesure sur son image, puis cale : centre, et haut comme les pictos voisins. */
const fs = require("fs"), path = require("path");
const sharp = require("sharp");
const { PICTOS } = require(path.join(__dirname, "..", "..", "..", "..", "src", "pictos_build.js"));
/* Les traces d'une piece : le premier groupe du dessin. */
const traces = html => { const g = /<g fill=[^>]*>([\s\S]*?)<\/g>/.exec(html); if (!g) throw new Error("pas de groupe"); return [...g[1].matchAll(/<(path|circle)\b([^>]*?)\/?>/g)].map(m => ({ sorte: m[1], attrs: m[2].replace(/\s*style="[^"]*"/, "").trim(), detail: /stroke:none/.test(m[2]) })); };
/* Une piece au trait : les contours en trait, les details (oeil, naseau) en aplat. */
const piece = (T, trait) => T.map(t => `<${t.sorte} ${t.attrs}${t.detail ? ' fill="currentColor" stroke="none"' : ""}/>`).join("");
const groupe = (T, trait, transfo) => `<g fill="none" stroke="currentColor" stroke-width="${trait}" stroke-linejoin="round" stroke-linecap="round" transform="${transfo}">${piece(T, trait)}</g>`;
/* Ce qui se voit d'un dessin, dans les unites de sa boite. */
async function vu(boite, html) {
  const [x, y, l, h] = boite.split(" ").map(Number), k = 20;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${boite}" width="${l * k}" height="${h * k}" style="color:#000"><rect x="${x}" y="${y}" width="${l}" height="${h}" fill="#fff"/>${html.replace(/currentColor/g, "#000")}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) if (data[j * info.width + i] < 128) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  return { g: x + x0 / k, d: x + (x1 + 1) / k, h: y + y0 / k, b: y + (y1 + 1) / k };
}
const a = n => Math.round(n * 1000) / 1000;

(async () => {
  const CAVALIER = traces(PICTOS.defi), PION = traces(PICTOS.ami);
  const out = {};
  /* La base d'une piece du site : une case de 45, ramenee a 48 et centree. */
  const BASE = "translate(-24 -24) scale(1.0667)";
  /* ---- Un cavalier, seul, dans la boite du menu (48, picto de 20 : 0,4167 point par unite). ---- */
  {
    const boite = "-24 -24 48 48", cible = 39, parUnite = 20 / 48;
    /* Premier jet a l'echelle 1, pour mesurer ; puis l'echelle qui donne 39 de haut (les pictos Phosphor : 208 sur 256). */
    let e = 1, trait = 3, html = "", v;
    for (let tour = 0; tour < 4; tour++) {
      trait = a(1.25 / parUnite / (e * 1.0667));
      html = groupe(CAVALIER, trait, `scale(${e}) ${BASE}`); v = await vu(boite, html);
      e = a(e * cible / (v.b - v.h));
    }
    trait = a(1.25 / parUnite / (e * 1.0667));
    v = await vu(boite, groupe(CAVALIER, trait, `scale(${e}) ${BASE}`));
    const dx = a(-(v.g + v.d) / 2), dy = a(-(v.h + v.b) / 2);
    html = groupe(CAVALIER, trait, `translate(${dx} ${dy}) scale(${e}) ${BASE}`); v = await vu(boite, html);
    out.cavalier = { boite, html, vu: [a(v.d - v.g), a(v.b - v.h)], centre: [a((v.g + v.d) / 2), a((v.h + v.b) / 2)], trait: a(trait * e * 1.0667 * parUnite) };
  }
  /* ---- Deux cavaliers face a face, au trait tous les deux, dans la boite large du menu (48 sur 33, picto de 29 sur 20). ---- */
  {
    const boite = "-24 -16.5 48 33", parUnite = 20 / 33;
    let e = .7, html = "", v, trait;
    const un = (sens, e, trait, dx, dy) => groupe(CAVALIER, trait, `translate(${dx} ${dy}) scale(${sens * e} ${e}) ${BASE}`);
    /* La largeur commande : les deux cavaliers et leur vide tiennent dans 45 des 48 de la boite. */
    const vide = 3, large = 45;
    for (let tour = 0; tour < 5; tour++) { trait = a(1.25 / parUnite / (e * 1.0667)); v = await vu(boite, un(1, e, trait, 0, 0)); e = a(e * (large - vide) / 2 / (v.d - v.g)); }
    trait = a(1.25 / parUnite / (e * 1.0667));
    /* Chacun cale a part : meme pied, 3 de vide entre les deux nez, le tout centre. */
    const g = await vu(boite, un(-1, e, trait, 0, 0)), d = await vu(boite, un(1, e, trait, 0, 0));
    const lg = g.d - g.g, ld = d.d - d.g, total = lg + vide + ld;
    const gx = a(-total / 2 - g.g), dx = a(-total / 2 + lg + vide - d.g), gy = a(-(g.h + g.b) / 2), dy = a(-(d.h + d.b) / 2);
    html = un(-1, e, trait, gx, gy) + un(1, e, trait, dx, dy); v = await vu(boite, html);
    out.deuxCavaliers = { boite, classe: "duo", html, vu: [a(v.d - v.g), a(v.b - v.h)], centre: [a((v.g + v.d) / 2), a((v.h + v.b) / 2)], trait: a(trait * e * 1.0667 * parUnite) };
  }
  /* ---- Deux pions cote a cote, au trait, dans la boite du menu. ---- */
  {
    const boite = "-24 -24 48 48", parUnite = 20 / 48;
    let e = .8, v, trait, html;
    const un = (e, trait, dx, dy) => groupe(PION, trait, `translate(${dx} ${dy}) scale(${e}) ${BASE}`);
    /* La largeur commande : les deux pions et leur vide tiennent dans 42 des 48 de la boite. */
    const vide = 3, large = 42;
    for (let tour = 0; tour < 5; tour++) { trait = a(1.25 / parUnite / (e * 1.0667)); v = await vu(boite, un(e, trait, 0, 0)); e = a(e * (large - vide) / 2 / (v.d - v.g)); }
    trait = a(1.25 / parUnite / (e * 1.0667));
    const p = await vu(boite, un(e, trait, 0, 0)), lp = p.d - p.g, total = 2 * lp + vide;
    const y = a(-(p.h + p.b) / 2), gx = a(-total / 2 - p.g), dx = a(-total / 2 + lp + vide - p.g);
    html = un(e, trait, gx, y) + un(e, trait, dx, y); v = await vu(boite, html);
    out.deuxPions = { boite, html, vu: [a(v.d - v.g), a(v.b - v.h)], centre: [a((v.g + v.d) / 2), a((v.h + v.b) / 2)], trait: a(trait * e * 1.0667 * parUnite) };
  }
  for (const [k, o] of Object.entries(out)) console.log(k + " : " + o.vu.join(" x ") + ", centre " + o.centre.join(" ; ") + ", trait " + o.trait + " point, " + o.html.length + " caracteres");
  fs.writeFileSync(path.join(__dirname, "pieces-trait.json"), JSON.stringify(out, null, 1) + "\n");
  /* Une feuille de controle, en grand et a la taille du menu. */
  if (process.argv[2]) {
    let s = "", x = 20;
    for (const o of Object.values(out)) { const [bx, by, bl, bh] = o.boite.split(" ").map(Number);
      s += `<svg x="${x}" y="20" width="${bl * 4}" height="${bh * 4}" viewBox="${o.boite}" style="color:#DDAE95">${o.html}</svg><svg x="${x}" y="230" width="${a(20 * bl / bh)}" height="20" viewBox="${o.boite}" style="color:#DDAE95">${o.html}</svg><svg x="${x + 60}" y="220" width="${a(40 * bl / bh)}" height="40" viewBox="${o.boite}" style="color:#DDAE95">${o.html}</svg>`; x += bl * 4 + 30; }
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="280"><rect width="100%" height="100%" fill="#171E1F"/>${s}</svg>`.replace(/currentColor/g, "#DDAE95"))).png().toFile(process.argv[2]);
  }
})().catch(e => { console.error(e); process.exit(1); });
