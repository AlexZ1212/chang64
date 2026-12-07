/* Refonte UI, lot 8 « pictos » (2026-12-07), suite : les deux dernieres lignes
   pleines du menu passent au trait, choix d'Alexandre sur la planche 36.

     node design/refonte-ui/lots/8-pictos/poser2.js

   Parties en cours    : le sablier (hourglass), « A, sablier » ;
   Duels entre membres : l'eclair (lightning), son idee (« Pourquoi pas un
                         eclair ? »). Un eclair plein est aussi le dessin de la
                         medaille « Eclair » (victoire en blitz) : il le sait
                         et garde l'eclair dans le menu (planche 37).
   Dessins Phosphor « regular » 2.1.1 (licence MIT), candidats.json. Les deux
   lignes portaient les pieces de leur carte, posees par jouer.js : la page
   porte maintenant le dessin, jouer.js ne pose plus rien dans le menu, et la
   regle de la case large (classe duo) s'en va. Le script ne se rejoue pas. */
const fs = require("fs"), path = require("path");
const C = require("./candidats.json");
const SRC = path.join(__dirname, "..", "..", "..", "..", "src");
const F = path.join(SRC, "template.html");
let s = fs.readFileSync(F, "utf8");
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error("introuvable ou en double : " + a.slice(0, 70)); s = s.replace(a, () => b); };
/* Parties en cours : l'enveloppe de repli laisse la place au sablier. */
rep('id="menuCorrLigne" hidden><svg class="tiroir-ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + C["envelope-simple"] + '"/>',
    'id="menuCorrLigne" hidden><svg class="tiroir-ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + C.hourglass + '"/>');
/* Duels entre membres : la case vide que jouer.js remplissait porte l'eclair. */
rep('data-vue-defis-membres="1"><svg class="tiroir-ico duo" viewBox="-24 -16.5 48 33" aria-hidden="true" focusable="false"></svg>',
    'data-vue-defis-membres="1"><svg class="tiroir-ico" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + C.lightning + '"/></svg>');
/* La case large des deux cavaliers n'a plus d'usage. */
const i = s.indexOf("/* Picto a deux pieces (les deux cavaliers des duels, jouer.js)"), fin = "@media(hover:hover){.tiroir-lien:hover .tiroir-ico.duo{--oeil:var(--raise)}}\n", j = s.indexOf(fin, i);
if (i < 0 || j < 0 || j - i > 700) throw new Error("regle duo introuvable");
s = s.slice(0, i) + s.slice(j + fin.length);
if (/tiroir-ico\.duo|tiroir-ico duo/.test(s)) throw new Error("il reste une trace de la case large");
fs.writeFileSync(F, s);
console.log("2 dessins poses, regle duo retiree");
