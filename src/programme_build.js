/* Le programme hors de la page (2026-11-28, etape 1A du plan « capacite a
   grandir », design/capacite/etat-des-lieux.md).

   Jusqu'ici tout le programme (moteur, ui.js, ui2.js, ui3.js et le lot de
   badges_build.js) etait ecrit dans chacune des dix pages d'accueil, en un
   seul bloc <script>. Il part maintenant dans des fichiers a part, sous
   /prog/, nommes par l'empreinte de leur contenu, charges en defer et gardes
   un an par le navigateur. La page ne garde que le theme, la langue et la
   traduction (grammaire.js, i18n.js, le dictionnaire) : elle s'affiche tout
   de suite dans la bonne langue.

   POURQUOI « DES FONCTIONS » PUIS « LE DEMARRAGE », ET PAS UN FICHIER PAR
   MORCEAU (ui.js, ui2.js, ui3.js...). Dans un seul script, le navigateur cree
   toutes les fonctions de premier niveau AVANT d'executer la moindre ligne :
   ui.js peut appeler au chargement une fonction ecrite dans badges.js (c'est
   le cas : echapper, defileMaj, eloEtat...). Et rien d'asynchrone ne tourne
   avant la fin du bloc : la fin de ui.js lance le demarrage par
   Promise.all([...]).then(...), qui ne s'execute qu'apres que tous les
   morceaux ont pose leurs enveloppes de setMode, finishPuzzle, etc.
   Avec un fichier par morceau, le navigateur execute les promesses en
   attente ENTRE deux fichiers : le demarrage partirait avant que les
   enveloppes des fichiers suivants existent, et un appel au chargement vers
   un fichier pas encore lu echouerait.
   D'ou le decoupage : les declarations de fonctions de premier niveau (qui
   n'executent rien) vont dans des fichiers « fonctions », et tout le reste,
   dans l'ordre exact du source, dans un seul fichier « demarrage », charge en
   dernier. Le navigateur fait donc exactement ce qu'il faisait avec le bloc
   unique : toutes les fonctions d'abord, puis le code dans l'ordre, puis les
   promesses. Les fichiers « fonctions » peuvent etre coupes ou on veut ; le
   fichier « demarrage » ne doit jamais l'etre.

   decouper(unites, groupes) : unites = [[nom, code minifie]] dans l'ordre de
   chargement ; groupes = [[nom de fichier, [noms d'unites]]]. Rend la liste
   des fichiers dans l'ordre ou la page les charge : { nom, chemin, code }.
   recoller(html, lire) : remet le contenu de ces fichiers dans le bloc en
   ligne de la page (pour jsdom, qui ne charge pas les scripts externes, et
   pour site-index.html des suites uitest*.js). lire(chemin) rend le code. */
const crypto = require("crypto");
let acorn;
try { acorn = require("acorn"); } catch (e) {
  console.error("acorn manquant : lancez `npm install acorn --no-save` puis relancez le build.");
  process.exit(1);
}
const ENTETE = "/* chang64 - GNU GPL v3 or later - https://chang64.com/LICENSE */\n";
const PREFIXE = "/prog/app-";

function empreinte(code) { return crypto.createHash("sha1").update(code, "utf8").digest("hex").slice(0, 10); }

function decouper(unites, groupes) {
  const groupeDe = new Map();
  for (const [fichier, noms] of groupes) for (const n of noms) {
    if (groupeDe.has(n)) throw new Error("Morceau du programme range deux fois : " + n);
    groupeDe.set(n, fichier);
  }
  const vus = new Set(unites.map(u => u[0]));
  for (const n of groupeDe.keys()) if (!vus.has(n)) throw new Error("Morceau du programme introuvable : " + n);
  const fonctions = new Map(groupes.map(g => [g[0], []])), demarrage = [];
  for (const [nom, code] of unites) {
    if (!groupeDe.has(nom)) throw new Error("Morceau du programme sans fichier : " + nom);
    const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script" });
    const decl = [], instr = [];
    for (const st of ast.body) {
      const s = code.slice(st.start, st.end);
      /* Une declaration de fonction de premier niveau n'execute rien : elle
         peut partir dans n'importe quel fichier « fonctions ». Tout le reste
         (let, const, class, enveloppes, appels) garde son ordre. */
      if (st.type === "FunctionDeclaration") decl.push(s);
      /* Point-virgule toujours pose : sans lui, une instruction qui finit par
         une fonction (a=function(){}) collee a la suivante qui commence par
         une parenthese deviendrait un appel. Un point-virgule de trop n'est
         qu'une instruction vide. */
      else instr.push(s.endsWith(";") ? s : s + ";");
    }
    if (decl.length) fonctions.get(groupeDe.get(nom)).push(decl.join("\n"));
    if (instr.length) demarrage.push(instr.join(""));
  }
  const fichiers = [...fonctions].map(([nom, l]) => ({ nom, code: ENTETE + l.join("\n") + "\n" }));
  fichiers.push({ nom: "demarrage", code: ENTETE + demarrage.join("\n") + "\n" });
  for (const f of fichiers) f.chemin = PREFIXE + f.nom + "." + empreinte(f.code) + ".js";
  return fichiers;
}

/* Les balises des fichiers du programme, juste apres le bloc en ligne. */
function balises(fichiers) { return fichiers.map(f => `<script src="${f.chemin}" defer></script>\n`).join(""); }

const MOTIF = /<\/script>\n((?:<script src="\/prog\/app-[^"]+" defer><\/script>\n)+)/;
/* lots (2026-11-29, etape 1C) : le code des lots charges a la demande
   (lots_build.js), recolle a la suite du programme, comme si le joueur les
   avait deja fait venir. Sans eux, la page est celle d'une premiere visite. */
function recoller(html, lire, lots) {
  const sans = c => c.startsWith(ENTETE) ? c.slice(ENTETE.length) : c;
  return html.replace(MOTIF, (m, tags) =>
    "\n" + [...tags.matchAll(/src="([^"]+)"/g)].map(x => sans(lire(x[1]))).join("") + (lots || []).map(sans).join("") + "</script>\n");
}

/* Textes legaux (2026-12-02) : hors de la page, lus par fetch. jsdom n'en fait
   pas : les suites les recoivent deja arrives, comme apres le chargement. */
function recollerLegaux(html, lire) {
  const m = /"legaux":"(\/data\/legaux-[a-z]+\.json)\?v=/.exec(html);
  return m ? html.replace("</body>", () => "<script>legauxTextes=" + lire(m[1]).replace(/</g, String.fromCharCode(92) + "u003c") + "</script></body>") : html;
}

module.exports = { decouper, balises, recoller, recollerLegaux, empreinte, PREFIXE };
