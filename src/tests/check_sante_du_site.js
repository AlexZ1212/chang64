/* Verification automatique de chang64.
   Lancement : node tests/check_sante_du_site.js

   Controles d ensemble que les suites ciblees ne couvrent pas : volumetrie,
   pages tronquees ou vides, restes de gabarit, metadonnees, fichiers de
   service. Ne regarde que le contenu visible pour les jetons et les valeurs
   indefinies : les gabarits et les comparaisons a undefined sont legitimes
   dans le code JavaScript embarque. */
const fs=require("fs"),path=require("path");
const S=require("path").join(__dirname,"..","site");
let ok=0,ko=0;
const T=(n,c,d)=>{if(c){ok++;console.log("  OK   "+n)}else{ko++;console.log("  FAIL "+n+(d?"  -> "+d:""))}};
const all=[];(function w(p){for(const f of fs.readdirSync(p)){const q=path.join(p,f);
  fs.statSync(q).isDirectory()?w(q):all.push(q);}})(S);
const html=all.filter(f=>f.endsWith(".html"));

console.log("\n--- Volumetrie ---");
console.log("  "+all.length+" fichiers, dont "+html.length+" pages HTML");
/* Seuil abaisse de 1900 a 400 le 2026-09-02 : la refonte en 13 pages de
   theme (au lieu d'une page par exercice) a fait chuter le nombre total de
   pages HTML sans rien retirer de reel -- 435 pages est la nouvelle norme,
   pas une regression. Le plancher reste utile pour detecter un build
   casse qui ne produirait presque rien. */
T("plus de 400 pages", html.length>=400, html.length);
/* 147, plus une image d'index des ouvertures par langue traduite depuis
   l'anglais (2026-10-25 : es, pt, de, ru). */
/* Plus six images par langue pour l'apercu du defi par lien (2026-11-18,
   defi_build.js : score a battre de 0 a 5). */
const NB_OG=147+require("../langues/registre.js").LANGUES.filter(l=>l.code!=="en"&&l.code!=="fr").length+6*require("../langues/registre.js").LANGUES.length;
T(NB_OG+" images de partage", fs.readdirSync(S+"/og").filter(f=>f.endsWith(".png")).length===NB_OG);

console.log("\n--- Aucune page vide ou tronquee ---");
/* Les pages d'apercu du defi (/d/, 2026-11-18) sont petites par nature : un
   en-tete de partage et un renvoi vers l'accueil. tests/check_defi_apercu.js
   verifie leur contenu. */
const petites=html.filter(f=>fs.statSync(f).size<1500).map(f=>f.replace(S,"")).filter(f=>!/^[\\/]d[\\/]/.test(f));
T("aucune page anormalement petite", petites.length===0, petites.slice(0,4).join(", "));
const malFermees=html.filter(f=>!fs.readFileSync(f,"utf8").trimEnd().endsWith("</html>")).map(f=>f.replace(S,""));
T("toutes les pages sont bien fermees", malFermees.length===0, malFermees.slice(0,4).join(", "));

console.log("\n--- Aucun reste de gabarit ---");
/* On ne regarde que le contenu visible : les gabarits ${...} et les
   comparaisons a undefined sont legitimes dans le code JavaScript embarque,
   les chercher partout produisait des faux positifs. */
const visible=f=>fs.readFileSync(f,"utf8")
  .replace(/<script[\s\S]*?<\/script>/g,"")
  .replace(/<style[\s\S]*?<\/style>/g,"")
  .replace(/<!--[\s\S]*?-->/g,"");
const jetons=html.filter(f=>/__[A-Z_]+__/.test(visible(f))).map(f=>f.replace(S,""));
T("aucun jeton non substitue dans le contenu", jetons.length===0, jetons.slice(0,4).join(", "));
const undef=html.filter(f=>/>undefined<|>NaN<|>null</.test(visible(f))).map(f=>f.replace(S,""));
T("aucun undefined, NaN ou null affiche", undef.length===0, undef.slice(0,4).join(", "));

console.log("\n--- Metadonnees completes ---");
const ech=html.filter(f=>!f.endsWith("404.html")).slice(0,300);
const sansTitre=ech.filter(f=>!/<title>[^<]{3,}<\/title>/.test(fs.readFileSync(f,"utf8")));
T("300 pages verifiees, toutes avec un titre", sansTitre.length===0, sansTitre.slice(0,3).map(f=>f.replace(S,"")).join(", "));
const sansDesc=ech.filter(f=>!/name="description" content="[^"]{20,}"/.test(fs.readFileSync(f,"utf8")));
T("toutes avec une description", sansDesc.length===0, sansDesc.slice(0,3).map(f=>f.replace(S,"")).join(", "));
const sansCanon=ech.filter(f=>!/rel="canonical"/.test(fs.readFileSync(f,"utf8")));
T("toutes avec une canonique", sansCanon.length===0, sansCanon.slice(0,3).map(f=>f.replace(S,"")).join(", "));

console.log("\n--- Le JavaScript principal s'execute ---");
const idx=fs.readFileSync(S+"/index.html","utf8");
/* Le plus long bloc <script> sans attribut : depuis le 2026-10-25, la page
   anglaise porte aussi en tete un court script de renvoi vers la langue
   retenue, et un bloc de donnees de langue precede le script principal. */
const m=[...idx.matchAll(/<script>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0];
let err=null; try{new (require("vm").Script)(m[1]);}catch(e){err=e.message;}
T("le script en ligne se parse", err===null, err);
/* Programme hors de la page (2026-11-28) : il vit dans des fichiers a part
   sous /prog/ (programme_build.js). Chacun doit exister, se parser, et rester
   sous le plafond par fichier ; la page elle-meme a son plafond du premier
   affichage. Memes seuils que check_poids_script.js. */
const prog=[...idx.matchAll(/<script src="(\/prog\/[^"]+)" defer><\/script>/g)].map(x=>x[1]);
T("la page charge son programme depuis /prog/", prog.length>=4, prog.join(" "));
/* Et les lots charges a la demande (lots.js, 2026-11-29), que la page ne cite pas. */
const lotsProg=fs.readdirSync(S+"/prog").filter(f=>/^lot-.+\.js$/.test(f)).map(f=>"/prog/"+f);
T("les lots charges a la demande sont sous /prog/", lotsProg.length>=1, lotsProg.join(" "));
for(const f of prog.concat(lotsProg)){
  const ex=fs.existsSync(S+f), code=ex?fs.readFileSync(S+f,"utf8"):"";
  let e2=null; try{new (require("vm").Script)(code);}catch(e){e2=e.message;}
  T(f+" existe et se parse", ex&&e2===null, ex?e2:"absent");
  T(f+" : plafond par fichier, moins de 600 000 caracteres", code.length<600000, code.length);
  /* La page remplacait les jetons (__NF__, __NL__...) quand le programme y
     vivait ; c'est maintenant la construction, avant d'ecrire le fichier. */
  T(f+" : aucun jeton de construction oublie", !/__[A-Z][A-Z0-9_]*__/.test(code), (code.match(/__[A-Z][A-Z0-9_]*__/)||[""])[0]);
}
for(const l of require("../langues/registre.js").CODES){
  const n=fs.readFileSync(path.join(S,l==="en"?"":l,"index.html"),"utf8").length;
  T("premier affichage : page "+l+" sous 500 000 caracteres", n<500000, n);
}
/* Seuil porte de 600 000 a 650 000 caracteres le 2026-11-22 (le script avait
   franchi les 600 000), puis ramene a 600 000 le 2026-11-23 : Alexandre a
   choisi d'alleger. Deux mesures, sans rien changer a l'ecran : les noms
   locaux sont raccourcis a la construction (environ 31 000 caracteres), et
   les textes anglais (mentions legales, confidentialite, variantes de ton)
   ne sont plus dans le script des dix langues mais dans le bloc de langue
   de la seule page anglaise (environ 18 500). Voir check_poids_script.js.
   Depuis le 2026-11-28 le bloc en ligne ne garde que la grammaire, la langue
   et la traduction : le seuil vaut pour chaque fichier du programme, plus
   haut. Ici, le bloc en ligne doit rester petit. */
T("taille raisonnable du bloc en ligne", m[1].length<20000, Math.round(m[1].length/1024)+" Ko");

console.log("\n--- Fichiers de service ---");
for(const f of ["/sitemap.xml","/robots.txt","/_headers","/_redirects","/manifest.webmanifest",
  "/sw.js","/LICENSE","/COPYING.CONTENT","/README.md","/openings-book.json","/404.html"])
  T(f, fs.existsSync(S+f));
T("service worker versionne", /chang64-\d{10,}/.test(fs.readFileSync(S+"/sw.js","utf8")));
let jerr=null; try{JSON.parse(fs.readFileSync(S+"/openings-book.json","utf8"));}catch(e){jerr=e.message;}
T("livre d'ouvertures lisible", jerr===null, jerr);
let merr=null; try{JSON.parse(fs.readFileSync(S+"/manifest.webmanifest","utf8"));}catch(e){merr=e.message;}
T("manifeste lisible", merr===null, merr);

console.log("\n=== "+ok+" OK, "+ko+" FAIL ===");
process.exit(ko?1:0);
