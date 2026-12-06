/* Planche des pictos du menu (refonte UI, 2026-12-06) : chaque ligne du tiroir
   avec son dessin, sur fond sombre, et en option des dessins proposes.
   NODE_PATH=src/node_modules node design/refonte-ui/outils/planche_pictos_menu.js src/template.html sortie.png [json [[nom,svg],...]] */
const sharp=require("sharp"),fs=require("fs");
const t=fs.readFileSync(process.argv[2],"utf8");
const deb=t.indexOf('id="menuTiroir"'), fin=t.indexOf('data-aller="privacy"',deb)+3000;
const z=t.slice(deb,fin);const L=[];
for(const m of z.matchAll(/<button[^>]*class="tiroir-lien"[^>]*>([\s\S]*?)<\/button>/g)){
  const svg=/<svg[\s\S]*?<\/svg>/.exec(m[1]);const nom=/data-t="([^"]*)"/.exec(m[1]);L.push([nom?nom[1]:"?",svg?svg[0]:""]);}
const extra=JSON.parse(process.argv[4]||"[]");for(const e of extra)L.push(e);
(async()=>{const c=[];L.forEach(([n,s],i)=>{const x=(i%6)*190,y=Math.floor(i/6)*150;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="140"><rect width="180" height="140" rx="10" fill="#171E1F"/><g transform="translate(62,14)" style="color:#EAECEA">${s.replace(/<svg[^>]*>/,'<svg width="56" height="56" viewBox="0 0 256 256" fill="currentColor">')}</g><text x="90" y="100" text-anchor="middle" font-family="Arial" font-size="13" fill="#EAECEA">${n.replace(/&/g,"&amp;").replace(/'/g,"’")}</text></svg>`;
 c.push({input:Buffer.from(svg),left:x+10,top:y+10});});
 await sharp({create:{width:6*190+10,height:Math.ceil(L.length/6)*150+10,channels:3,background:"#0F1414"}}).composite(c).png().toFile(process.argv[3]);console.log(L.length);})();
