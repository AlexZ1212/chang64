/* Verification automatique de chang64.
   Lancement : node tests/check_groupes_parties.js

   Classes et parties entre membres (2026-11-30, phase 4 ; decisions
   d'Alexandre par QCM le 28/11 et le 30/11). Le serveur des parties
   (worker-parties/index.js), essaye par le serveur local avec le serveur du
   compte et celui des classes, sur la meme fausse base :
   - un eleve protege (membre d'une Classe) n'est invite a une partie, en
     direct comme par correspondance, que par ses amis, ses camarades et son
     enseignant ; un inconnu recoit « adversaire inconnu », comme pour toute
     fiche privee ;
   - il ne joue pas contre un adversaire au hasard : « chercher » lui est
     refuse (403 « protege »), en direct comme par correspondance, et une
     recherche qu'il avait ouverte avant d'entrer dans la classe n'est plus
     rejointe par personne ;
   - de lui-meme, il n'invite et n'accepte que ses amis deja faits, ses
     camarades et son enseignant (choix d'Alexandre du 30/11) ; une invitation
     d'un inconnu recue avant la classe ne lui est plus montree et attend ;
   - dans un Club, rien d'automatique ;
   - en quittant la classe, il retrouve l'adversaire au hasard ; ses anciens
     camarades ne comptent plus comme des amis ;
   - les regles sont celles de functions/api/groupe/regles.js, les memes que
     pour le serveur du compte. */
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");

(async () => {
  const serveur = spawn(process.execPath, [path.join(__dirname, "..", "serveur_local.js"), "0"], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    const BASE = await new Promise((res, rej) => {
      let lu = ""; serveur.stdout.on("data", d => { lu += d; const m = lu.match(/http:\/\/localhost:\d+/); if (m) res(m[0]); });
      serveur.once("exit", () => rej(new Error("le serveur local ne demarre pas")));
    });
    const http = async (route, corps, cookie, methode) => {
      const rep = await fetch(BASE + route, { method: methode || "POST", headers: Object.assign({ Origin: BASE }, corps === undefined ? {} : { "Content-Type": "application/json" }, cookie ? { Cookie: cookie } : {}), body: corps === undefined ? undefined : JSON.stringify(corps) });
      let j = null; try { j = await rep.json(); } catch (e) {}
      return { s: rep.status, j, cookie: (rep.headers.get("set-cookie") || "").split(";")[0] };
    };
    const ouvrir = async p => { const r = await http("/api/compte/creer", { pseudo: p, code: code(1) }); if (r.s !== 201) throw new Error("compte " + p + " : " + JSON.stringify(r.j)); return r.cookie; };
    const inviter = (de, a, cad) => http("/api/partie/creer", { cad, adv: a }, de);
    const refusee = r => r.s === 404 && r.j && r.j.erreur === "adversaire";
    const passee = r => r.s < 300 && r.j && !r.j.erreur && typeof r.j.id === "string";
    const chercher = (k, cad) => http("/api/partie/chercher", { cad }, k);
    let r;

    console.log("--- Une Classe : son enseignant, deux eleves ; une inconnue ---");
    const kProf = await ouvrir("M_Lefort"), kTigre = await ouvrir("Tigre_vert"), kLune = await ouvrir("Lune88"), kZoe = await ouvrir("Zoe_inconnue"), kNina = await ouvrir("Nina_6e");
    r = await http("/api/groupe/creer", { sorte: 1 }, kProf);
    T("le serveur local sert aussi les classes : classe creee", r.s === 201 && /^[A-HJKMNP-Z2-9]{6}$/.test(r.j.code), JSON.stringify(r));
    const classe = r.j.id, codeClasse = r.j.code;
    /* Avant d'entrer dans la classe, Nina ouvre une recherche d'adversaire au hasard par correspondance. */
    r = await chercher(kNina, 7);
    T("Nina, pas encore eleve, ouvre une recherche au hasard (3 jours par coup)", r.s === 200 && r.j.attente === true, JSON.stringify(r));
    const rechercheNina = r.j.id;
    /* Avant la classe aussi : Tigre a un ami, et une inconnue l'invite (par correspondance et en direct). */
    const kVieil = await ouvrir("Vieil_ami");
    await http("/api/compte/ami-ajouter", { pseudo: "Vieil_ami" }, kTigre);
    await http("/api/compte/ami-accepter", { pseudo: "Tigre_vert" }, kVieil);
    const invAvant = await inviter(kZoe, "Tigre_vert", 8);
    await inviter(kZoe, "Tigre_vert", 1);
    r = await http("/api/partie/invitations", undefined, kTigre, "GET");
    T("avant la classe : Tigre recoit les invitations d'une inconnue", passee(invAvant) && r.j.liste.length === 1 && r.j.corr.filter(x => x.s === "invite").length === 1, JSON.stringify(r.j));
    for (const k of [kTigre, kLune, kNina]) r = await http("/api/groupe/rejoindre", { code: codeClasse }, k);
    T("les trois eleves rejoignent ; leur fiche est privee et verrouillee", r.s === 201 && (r = await http("/api/compte/etat", undefined, kTigre, "GET")).j.prive === 1 && r.j.classe === 1, JSON.stringify(r));

    console.log("--- Un inconnu ne peut pas l'inviter ---");
    T("invitation d'une inconnue, par correspondance : comme un pseudo inconnu", refusee(r = await inviter(kZoe, "Tigre_vert", 6)), JSON.stringify(r));
    T("invitation d'une inconnue, en direct : pareil", refusee(r = await inviter(kZoe, "Tigre_vert", 0)), JSON.stringify(r));
    T("...en Blitz aussi", refusee(r = await inviter(kZoe, "Tigre_vert", 9)), JSON.stringify(r));
    r = await http("/api/partie/invitations", undefined, kTigre, "GET");
    T("aucune invitation d'inconnu ne lui est montree, pas meme celles d'avant la classe", r.s === 200 && r.j.liste.length === 0 && r.j.corr.length === 0, JSON.stringify(r.j));
    r = await http("/api/partie/accepter", { id: invAvant.j.id }, kTigre);
    T("accepter l'invitation d'une inconnue recue avant la classe : 403 « classe »", r.s === 403 && r.j.erreur === "classe", JSON.stringify(r));

    console.log("--- Camarades et enseignant comptent comme des amis ---");
    T("une camarade l'invite par correspondance", passee(r = await inviter(kLune, "Tigre_vert", 6)), JSON.stringify(r));
    T("son enseignant l'invite en direct", passee(r = await inviter(kProf, "Tigre_vert", 0)), JSON.stringify(r));
    r = await http("/api/partie/invitations", undefined, kTigre, "GET");
    T("les deux invitations sont chez lui", r.j.liste.length === 1 && r.j.liste[0].p === "M_Lefort" && r.j.corr.length === 1, JSON.stringify(r.j));
    await http("/api/compte/prive", { prive: 1 }, kProf);
    T("l'enseignant en fiche privee : son eleve l'invite, une inconnue non", passee(await inviter(kTigre, "M_Lefort", 6)) && refusee(await inviter(kZoe, "M_Lefort", 6)));
    T("lui-meme invite une camarade", passee(r = await inviter(kTigre, "Lune88", 7)), JSON.stringify(r));

    console.log("--- De lui-meme, il n'invite que ses amis, ses camarades et son enseignant ---");
    r = await inviter(kTigre, "Zoe_inconnue", 6);
    T("il invite une inconnue publique par correspondance : 403 « classe »", r.s === 403 && r.j.erreur === "classe", JSON.stringify(r));
    r = await inviter(kTigre, "Zoe_inconnue", 0);
    T("...en direct : pareil", r.s === 403 && r.j.erreur === "classe", JSON.stringify(r));
    r = await http("/api/partie/invitations", undefined, kZoe, "GET");
    T("rien n'est arrive chez l'inconnue", r.j.liste.length === 0 && r.j.corr.filter(x => x.s === "invite").length === 0, JSON.stringify(r.j));
    T("un pseudo qui n'existe pas reste « adversaire inconnu » (404)", refusee(await inviter(kTigre, "Personne_ici", 6)));
    T("il invite son ami d'avant la classe", passee(r = await inviter(kTigre, "Vieil_ami", 6)), JSON.stringify(r));
    T("un membre sans classe invite toujours qui il veut", passee(r = await inviter(kZoe, "Vieil_ami", 6)), JSON.stringify(r));

    console.log("--- Pas d'adversaire au hasard pour un eleve protege ---");
    r = await chercher(kTigre, 0);
    T("en direct : 403 « protege »", r.s === 403 && r.j.erreur === "protege", JSON.stringify(r));
    r = await chercher(kTigre, 9);
    T("en Blitz : pareil", r.s === 403 && r.j.erreur === "protege");
    r = await chercher(kTigre, 6);
    T("par correspondance : pareil", r.s === 403 && r.j.erreur === "protege");
    T("quitter la salle d'attente reste permis", (await http("/api/partie/chercher-fin", {}, kTigre)).s === 200);
    r = await chercher(kZoe, 7);
    T("la recherche ouverte par Nina avant la classe n'est plus rejointe : l'inconnue ouvre la sienne", r.s === 200 && r.j.attente === true && r.j.id !== rechercheNina, JSON.stringify(r));
    const kMax = await ouvrir("Max_inconnu");
    r = await chercher(kMax, 7);
    T("...et deux inconnus se trouvent toujours entre eux", r.s === 200 && r.j.attente === false && r.j.id !== rechercheNina, JSON.stringify(r));
    r = await chercher(kZoe, 0);
    T("en direct, un membre ordinaire cherche comme avant", r.s === 200 && typeof r.j.id === "string", JSON.stringify(r));
    await http("/api/partie/chercher-fin", {}, kZoe);

    console.log("--- Dans un Club, rien d'automatique ---");
    const kAna = await ouvrir("Ana_club"), kBob = await ouvrir("Bob_club");
    r = await http("/api/groupe/creer", { sorte: 2 }, kProf);
    for (const k of [kAna, kBob]) await http("/api/groupe/rejoindre", { code: r.j.code }, k);
    r = await chercher(kAna, 8);
    T("un membre de club cherche un adversaire au hasard", r.s === 200 && r.j.attente === true, JSON.stringify(r));
    T("un membre de club, fiche publique, est invite par n'importe qui", passee(await inviter(kZoe, "Ana_club", 6)));
    await http("/api/compte/prive", { prive: 1 }, kAna);
    T("en fiche privee, il est ferme aux autres membres du club et au responsable", refusee(await inviter(kBob, "Ana_club", 6)) && refusee(await inviter(kProf, "Ana_club", 6)));

    console.log("--- En quittant la classe ---");
    T("Tigre quitte la classe", (await http("/api/groupe/quitter", { g: classe }, kTigre)).s === 200);
    r = await chercher(kTigre, 8);
    T("il retrouve l'adversaire au hasard", r.s === 200 && typeof r.j.id === "string", JSON.stringify(r));
    T("sa fiche reste privee : ses anciens camarades et l'enseignant ne l'invitent plus", refusee(await inviter(kLune, "Tigre_vert", 7)) && refusee(await inviter(kProf, "Tigre_vert", 7)));
    T("il invite de nouveau qui il veut", passee(r = await inviter(kTigre, "Zoe_inconnue", 6)), JSON.stringify(r));
    r = await http("/api/partie/invitations", undefined, kTigre, "GET");
    T("l'invitation de l'inconnue, qui attendait, lui est de nouveau montree", r.j.corr.some(x => x.s === "invite" && x.id === invAvant.j.id), JSON.stringify(r.j.corr));
    r = await http("/api/partie/accepter", { id: invAvant.j.id }, kTigre);
    T("...et il peut l'accepter", r.s === 200 && r.j.ok === true, JSON.stringify(r));
  } finally { serveur.kill(); }

  console.log("--- Le code lui-meme ---");
  const src = fs.readFileSync(path.join(__dirname, "..", "worker-parties", "index.js"), "utf8");
  T("le serveur des parties lit les memes regles que le serveur du compte", src.includes('import { protege, lies, horsDeSaClasse } from "../functions/api/groupe/regles.js";'));
  T("creer refuse l'invitation d'un eleve protege vers un inconnu", src.includes('if (await horsDeSaClasse(env, s.id, adv.id)) return erreur("classe", 403);'));
  T("fermePourInconnus passe par lies()", /async function fermePourInconnus[\s\S]{0,700}lies\(env, cible, demandeur\)/.test(src));
  T("chercher refuse un eleve protege avant toute autre chose", /route === "chercher" && await protege\(env, s\.id\)/.test(src));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
