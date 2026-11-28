/* Planche du badge « Tout doux » (28/11) : les quatre propositions de
   dessins.js, passees par le calage des medailles (design/badges/ajuster.js)
   et le controle des contacts (verif-contacts.js), rendues avec la vraie
   fonction de medaille du site (bxMedaille, src/badges.js), gagnee, en
   grand et a la taille de la collection, a cote des quatre robots existants.
   Usage : node design/petits-points-2811/planche-tout-doux.js
   Ecrit design/petits-points-2811/planche-tout-doux.png et propositions.json (dessins cales). */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const RACINE = path.join(__dirname, "..", "..");
const { ouvrir } = require(path.join(RACINE, "src", "tests", "outils", "chrome_sans_fenetre.js"));
const { PROPOSITIONS } = require("./dessins.js");
const M = JSON.parse(fs.readFileSync(path.join(RACINE, "src", "badges-medailles.json"), "utf8"));
const SYM = path.join(RACINE, "design", "badges", "symboles.json");
const garde = fs.readFileSync(SYM);
let cales;
try {
  const S = {};
  for (const [k, , s] of PROPOSITIONS) S["tout_doux_" + k] = { s, m: "bronze" };
  fs.writeFileSync(SYM, JSON.stringify(S));
  execFileSync(process.execPath, [path.join(RACINE, "design", "badges", "ajuster.js")], { stdio: "inherit" });
  execFileSync(process.execPath, [path.join(RACINE, "design", "badges", "verif-contacts.js")], { stdio: "inherit" });
  cales = JSON.parse(fs.readFileSync(SYM, "utf8"));
} finally { fs.writeFileSync(SYM, garde); }
fs.writeFileSync(path.join(__dirname, "propositions.json"), JSON.stringify(cales));

const src = fs.readFileSync(path.join(RACINE, "src", "badges.js"), "utf8");
const code = src.match(/const BX_METAUX=\{[\s\S]*?\n\};/)[0] + "\nlet bxN=0;\n" + src.match(/function bxMedaille\(id,gagne\)\{[\s\S]*?\n\}/)[0];
const med = (id, md, taille) => `{const s=${JSON.stringify(md)};bxMedailles[${JSON.stringify(id)}]=s;}`;
const cases = [];
for (const [k, lib] of PROPOSITIONS) cases.push(["tout_doux_" + k, k + ". " + lib, ["bronze", cales["tout_doux_" + k].s]]);
const existants = [["jeu_niv1", "Robot apprenti"], ["jeu_niv2", "Robot du dimanche"], ["jeu_niv3", "Robot costaud"], ["jeu_niv4", "Robot coriace"]].map(([id, n]) => [id, n, M[id]]);

(async () => {
  const c = await ouvrir({ largeur: 720, hauteur: 560 });
  await c.aller("about:blank");
  const page = `(function(){
    ${code}
    const bxMedailles={};
    window.bxMedailles=bxMedailles;
    const A=${JSON.stringify(cases)},E=${JSON.stringify(existants)};
    for(const [id,,md] of A.concat(E))bxMedailles[id]=md;
    const fig=(id,lib,t)=>'<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;width:'+(t+40)+'px"><div style="width:'+t+'px;height:'+t+'px">'+bxMedaille(id,true).replace('<svg ','<svg width="'+t+'" height="'+t+'" ')+'</div><figcaption style="font:600 13px system-ui;color:#ECEAE3;text-align:center">'+lib+'</figcaption></figure>';
    document.body.style.cssText="margin:0;background:#1A201E;padding:18px 20px;font-family:system-ui";
    document.body.innerHTML=
      '<p style="margin:0 0 10px;font:700 16px system-ui;color:#ECEAE3">Badge Tout doux : quatre propositions (bronze, gagnée)</p>'+
      '<div style="display:flex;gap:16px;margin-bottom:14px">'+A.map(a=>fig(a[0],a[1],120)).join("")+'</div>'+
      '<p style="margin:0 0 6px;font:600 13px system-ui;color:#9FB0A8">À la taille de la collection, à côté des quatre robots d’aujourd’hui</p>'+
      '<div style="display:flex;gap:2px;flex-wrap:wrap">'+A.map(a=>fig(a[0],a[0].slice(-1),56)).join("")+E.map(e=>fig(e[0],e[1],56)).join("")+'</div>';
    return 1})()`;
  await c.js(page.replace(/\n\s*/g, "\n"));
  await c.attendre(300);
  await c.capture(path.join(__dirname, "planche-tout-doux.png"));
  await c.fermer();
  console.log("planche ecrite");
})();
