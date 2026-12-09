/* Verification automatique de chang64.
   Lancement : node tests/check_fiche_privee.js

   Fiche privee (2026-11-24, choix d'Alexandre par QCM : tout cacher, eteinte
   par defaut, phrase pour les parents dans Mon compte et Confidentialite).
   Colonne comptes.prive. Allumee :
   - la fiche (GET profil) ne s'ouvre qu'a lui et a ses amis, jamais en cache ;
   - absent des tableaux (classement.js), des rangs des autres fiches, des
     ligues et de la recherche de membres ;
   - seuls ses amis l'invitent (duel ici ; partie en direct ou par
     correspondance dans le Worker des parties, essaye par le serveur local) ;
     personne ne lui envoie de demande d'ami ; rien ne denonce le reglage ;
   - lui peut encore envoyer une demande d'ami ;
   - une base sans la colonne : tout le monde est public, rien ne casse.

   Verrou (2026-11-28, chantier 24, choix d'Alexandre par QCM : un ecran a
   part) : rouvrir une fiche privee demande le code du compte, verifie par le
   serveur avec la meme limite d'essais que la connexion. La fermer ne
   demande rien. */
const path = require("path"), { pathToFileURL } = require("url"), { spawn } = require("child_process");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
  const cl = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "classement.js")).href);
  let env = { DB: fausseD1() };
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  async function appel(methode, route, corps, cookie) {
    const h = { Origin: "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = "application/json";
    if (cookie) h.Cookie = cookie;
    const [r0, q] = route.split("?");
    const req = new Request("https://chang64.com/api/compte/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const rep = await mod.onRequest({ request: req, env, params: { route: r0.split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    return { s: rep.status, j, cookie: (rep.headers.get("Set-Cookie") || "").split(";")[0], cache: rep.headers.get("Cache-Control") };
  }
  const tableau = async par => {
    const rep = await cl.onRequestGet({ request: new Request("https://chang64.com/api/classement?par=" + par), env });
    return (await rep.json()).joueurs.map(x => x.p);
  };
  const creer = async (p, solved) => (await appel("POST", "creer", { pseudo: p, code: code(1), donnees: { progress: { solved, rating: 900, days: 2 } } })).cookie;

  console.log("--- Eteinte par defaut ---");
  const cLea = await creer("Lea", 50), cBen = await creer("Ben", 20), cZoe = await creer("Zoe", 10);
  T("un nouveau compte est public", lignes("SELECT prive FROM comptes WHERE pseudo = 'Lea'")[0].prive === 0);
  T("l'etat du compte le dit", (await appel("GET", "etat", undefined, cLea)).j.prive === 0);
  T("dans les tableaux", (await tableau("resolus")).includes("Lea"));
  T("dans la recherche", (await appel("GET", "membres?q=Le", undefined, cZoe)).j.membres.includes("Lea"));

  console.log("--- Lea envoie une demande a Ben, Ben accepte ---");
  T("demande de Lea a Ben", (await appel("POST", "ami-ajouter", { pseudo: "Ben" }, cLea)).s === 202);
  T("Ben accepte", (await appel("POST", "ami-accepter", { pseudo: "Lea" }, cBen)).s < 300 && lignes("SELECT COUNT(*) AS n FROM amis")[0].n === 2);

  console.log("--- Lea allume la fiche privee ---");
  T("sans session : refuse", (await appel("POST", "prive", { prive: 1 })).s === 401);
  T("valeur farfelue : refusee", (await appel("POST", "prive", { prive: "oui" }, cLea)).s === 400);
  T("Lea l'allume", (await appel("POST", "prive", { prive: 1 }, cLea)).s === 200 && lignes("SELECT prive FROM comptes WHERE pseudo = 'Lea'")[0].prive === 1);
  T("l'etat du compte le dit", (await appel("GET", "etat", undefined, cLea)).j.prive === 1);

  console.log("--- Sa fiche ---");
  let r = await appel("GET", "profil?p=Lea");
  T("sans session : « fiche privee » (403), pas de chiffres", r.s === 403 && r.j.erreur === "prive" && r.j.r === undefined);
  r = await appel("GET", "profil?p=Lea", undefined, cZoe);
  T("Zoe, inconnue : 403 aussi", r.s === 403 && r.j.erreur === "prive");
  r = await appel("GET", "profil?p=Lea", undefined, cLea);
  T("Lea voit sa fiche, marquee privee, jamais en cache", r.s === 200 && r.j.p === "Lea" && r.j.prive === 1 && r.cache === "no-store");
  r = await appel("GET", "profil?p=Lea", undefined, cBen);
  T("Ben, son ami, la voit aussi", r.s === 200 && r.j.r === 50 && r.j.prive === 1);
  r = await appel("GET", "profil?p=Ben");
  T("la fiche publique de Ben : 1er des exercices resolus (Lea n'est plus comptee devant)", r.s === 200 && r.j.rangs.r === 1 && r.j.prive === undefined, JSON.stringify(r.j.rangs));

  console.log("--- Tableaux et recherche ---");
  for (const par of ["resolus", "note", "serie", "tout"]) T("tableau « " + par + " » : Lea absente", !(await tableau(par)).includes("Lea") && (await tableau(par)).includes("Ben"));
  T("recherche : Lea absente", !(await appel("GET", "membres?q=Le", undefined, cZoe)).j.membres.includes("Lea"));

  console.log("--- Les inconnus ---");
  r = await appel("POST", "ami-ajouter", { pseudo: "Lea" }, cZoe);
  T("demande d'ami de Zoe : repond « envoyee », rien n'est pose", r.s === 202 && r.j.etat === "demande" && lignes("SELECT COUNT(*) AS n FROM demandes_amis WHERE a = (SELECT id FROM comptes WHERE pseudo = 'Lea')")[0].n === 0);
  const EXOS = "000a000b000c000d000e", duel = a => ({ a, exos: EXOS, r: "22102", t: 95 });
  T("duel de Zoe : comme un pseudo inconnu (404)", (await appel("POST", "defi-envoyer", duel("Lea"), cZoe)).s === 404);
  T("duel de Ben, son ami : passe", (await appel("POST", "defi-envoyer", duel("Lea"), cBen)).s === 201);
  T("Lea peut encore demander Zoe en amie", (await appel("POST", "ami-ajouter", { pseudo: "Zoe" }, cLea)).s === 202 && lignes("SELECT COUNT(*) AS n FROM demandes_amis")[0].n === 1);

  console.log("--- Export ---");
  T("l'export de Lea contient ses donnees", (await appel("GET", "exporter", undefined, cLea)).s === 200);

  console.log("--- Verrou : l'eteindre demande le code du compte ---");
  const estPrivee = () => lignes("SELECT prive FROM comptes WHERE pseudo = 'Lea'")[0].prive === 1;
  r = await appel("POST", "prive", { prive: 0 }, cLea);
  T("sans code : refuse (400), la fiche reste privee", r.s === 400 && r.j.erreur === "code" && estPrivee(), JSON.stringify(r.j));
  r = await appel("POST", "prive", { prive: 0, code: "123456" }, cLea);
  T("un code non etire (les chiffres tels quels) : refuse aussi", r.s === 400 && estPrivee());
  T("un refus sans code ne compte pas comme un essai", lignes("SELECT COUNT(*) AS n FROM essais")[0].n === 0);
  r = await appel("POST", "prive", { prive: 0, code: code(7) }, cLea);
  T("mauvais code : 401, la fiche reste privee", r.s === 401 && r.j.erreur === "identifiants" && estPrivee(), JSON.stringify(r.j));
  T("le mauvais code est compte comme un faux code de connexion", lignes("SELECT MAX(n) AS n FROM essais")[0].n === 1);
  T("sans session, meme avec le bon code : 401", (await appel("POST", "prive", { prive: 0, code: code(1) })).s === 401 && estPrivee());
  T("avec la session d'un autre et son propre code : rien ne bouge chez Lea", (await appel("POST", "prive", { prive: 0, code: code(1) }, cZoe)).s === 200 && estPrivee());
  T("la rallumer alors qu'elle l'est deja : sans code", (await appel("POST", "prive", { prive: 1 }, cLea)).s === 200 && estPrivee());
  for (let i = 0; i < 4; i++) r = await appel("POST", "prive", { prive: 0, code: code(20 + i) }, cLea);
  r = await appel("POST", "prive", { prive: 0, code: code(1) }, cLea);
  T("cinq mauvais codes : bloque, meme avec le bon ensuite (un enfant ne les essaie pas tous)", r.s === 429 && r.j.erreur === "bloque" && r.j.attendre > 0 && estPrivee(), JSON.stringify(r.j));
  env.DB.brut.exec("DELETE FROM essais");

  console.log("--- Elle l'eteint, avec le code ---");
  r = await appel("POST", "prive", { prive: 0, code: code(1) }, cLea);
  T("Lea l'eteint", r.s === 200 && r.j.prive === 0 && !estPrivee(), JSON.stringify(r.j));
  T("une fiche deja publique : l'eteindre encore ne demande pas de code", (await appel("POST", "prive", { prive: 0 }, cLea)).s === 200);
  T("sa fiche se rouvre a tous", (await appel("GET", "profil?p=Lea")).s === 200);
  T("elle revient dans les tableaux et la recherche", (await tableau("resolus")).includes("Lea") && (await appel("GET", "membres?q=Le", undefined, cZoe)).j.membres.includes("Lea"));

  console.log("--- Une base sans la colonne prive ---");
  env = { DB: fausseD1() };
  /* Une base aussi ancienne n'a pas non plus les index du lot A (2026-11-28), qui portent sur ces colonnes. */
  for (const i of ["comptes_serie", "comptes_badges", "comptes_sprint", "comptes_direct", "comptes_duels", "comptes_coord", "comptes_note_classes"]) env.DB.brut.exec("DROP INDEX IF EXISTS " + i);
  env.DB.brut.exec("ALTER TABLE comptes DROP COLUMN prive");
  const cA = await creer("Anna", 30), cB = await creer("Boris", 5);
  T("tableaux, recherche, fiche, etat, demande d'ami et duel marchent encore",
    (await tableau("resolus")).includes("Anna") && (await tableau("tout")).includes("Anna") &&
    (await appel("GET", "membres?q=An", undefined, cB)).j.membres.includes("Anna") &&
    (await appel("GET", "profil?p=Anna")).s === 200 && (await appel("GET", "etat", undefined, cA)).j.prive === 0 &&
    (await appel("POST", "ami-ajouter", { pseudo: "Anna" }, cB)).s === 202 && (await appel("POST", "defi-envoyer", duel("Anna"), cB)).s === 201);
  T("le reglage, lui, repond « indisponible »", (await appel("POST", "prive", { prive: 1 }, cA)).s === 503);

  console.log("--- Le serveur des parties (serveur local) ---");
  const serveur = spawn(process.execPath, [path.join(__dirname, "..", "serveur_local.js"), "0"], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    const BASE = await new Promise((res, rej) => {
      let lu = ""; serveur.stdout.on("data", d => { lu += d; const m = lu.match(/http:\/\/localhost:\d+/); if (m) res(m[0]); });
      serveur.once("exit", () => rej(new Error("le serveur local ne demarre pas")));
    });
    const http = async (route, corps, cookie) => {
      const rep = await fetch(BASE + route, { method: "POST", headers: Object.assign({ Origin: BASE, "Content-Type": "application/json" }, cookie ? { Cookie: cookie } : {}), body: JSON.stringify(corps) });
      let j = null; try { j = await rep.json(); } catch (e) {}
      return { s: rep.status, j, cookie: (rep.headers.get("set-cookie") || "").split(";")[0] };
    };
    const ouvrir = async p => (await http("/api/compte/creer", { pseudo: p, code: code(1) })).cookie;
    const kLea = await ouvrir("Lea"), kBen = await ouvrir("Ben"), kZoe = await ouvrir("Zoe");
    await http("/api/compte/ami-ajouter", { pseudo: "Ben" }, kLea);
    await http("/api/compte/ami-accepter", { pseudo: "Lea" }, kBen);
    T("Lea allume sa fiche privee", (await http("/api/compte/prive", { prive: 1 }, kLea)).s === 200);
    r = await http("/api/partie/creer", { cad: 6, adv: "Lea" }, kZoe);
    T("invitation de Zoe (correspondance) : comme un pseudo inconnu", r.s === 404 && r.j && r.j.erreur === "adversaire", JSON.stringify(r));
    r = await http("/api/partie/creer", { cad: 0, adv: "Lea" }, kZoe);
    T("invitation de Zoe (en direct) : pareil", r.s === 404 && r.j && r.j.erreur === "adversaire", JSON.stringify(r));
    r = await http("/api/partie/creer", { cad: 6, adv: "Lea" }, kBen);
    T("invitation de Ben, son ami : passe", r.s < 300 && r.j && !r.j.erreur, JSON.stringify(r));
  } finally { serveur.kill(); }

  console.log("--- Dans la page ---");
  {
    const { ouvrir } = require("./outils/page_langue.js");
    const w = await ouvrir("fr"), d = w.document, $ = id => d.getElementById(id);
    const net = x => String(x).replace(/\s+/g, " ").trim();
    let fiche = { s: 403, j: { erreur: "prive" } };
    w.fetch = url => String(url).includes("/api/compte/profil") ? Promise.resolve({ status: fiche.s, ok: fiche.s === 200, json: () => Promise.resolve(fiche.j) }) : Promise.reject(new Error("non"));
    w.eval("cppCache={}"); await w.eval("cppOuvrir('Lea')");
    T("la fiche d'un membre prive : « Ce joueur a une fiche privee. », rien d'autre que Fermer",
      net($("cpProfilContenu").textContent).includes("Ce joueur a une fiche privée.") && !$("cpProfilContenu").querySelector("[data-cpa], [data-cpp-defier]"), net($("cpProfilContenu").textContent));
    w.eval("cppFermer()");
    fiche = { s: 500, j: { erreur: "serveur" } };
    w.eval("cppCache={}"); await w.eval("cppOuvrir('Ben')");
    T("une autre erreur garde son message", !net($("cpProfilContenu").textContent).includes("fiche privée"), net($("cpProfilContenu").textContent));
    w.eval("cppFermer()");
    w.eval("cp={pseudo:'Lea',pays:'',prive:1,sync:Date.now()};cpVue('connecte')");
    const b = $("cpPrive");
    T("Mon compte : l'interrupteur « Fiche privee », allume, avec la phrase pour les parents", !!b && b.getAttribute("role") === "switch" && b.getAttribute("aria-checked") === "true" &&
      net(b.textContent) === "Fiche privée" && net($("cpPriveAide").textContent).startsWith("Pour un enfant : allume-la."));
    T("la phrase previent : l'eteindre demande le code", net($("cpPriveAide").textContent).endsWith("Pour l'éteindre, il faut le code du compte."), net($("cpPriveAide").textContent));

    console.log("--- Dans la page : le verrou ---");
    const envois = [];
    let reponse = { s: 401, j: { erreur: "identifiants" } };
    w.eval("cp.cle='lea'");
    w.eval("cpEtirer=async(cle,code)=>'etire:'+cle+':'+code");
    w.fetch = (url, o) => { envois.push({ url: String(url), corps: o && o.body ? JSON.parse(o.body) : null }); return Promise.resolve({ status: reponse.s, ok: reponse.s === 200, json: () => Promise.resolve(reponse.j) }); };
    const clic = e => e.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
    const attendre = async cond => { for (let i = 0; i < 100 && !cond(); i++) await new Promise(r => setTimeout(r, 10)); return cond(); };
    clic($("cpPrive"));
    await attendre(() => !!$("cpPriveOuvrirOk"));
    T("toucher l'interrupteur allume n'envoie rien : un ecran demande le code", envois.length === 0 && !!$("cpPriveOuvrirOk") && !!$("cpAncien") && $("cpAncien").type === "password" && w.eval("cp.prive") === 1);
    const vue = $("menuCompteVue");
    T("l'ecran : titre, phrase, champ « Ton code », bouton, retour",
      net(vue.querySelector("h3").textContent) === "Rendre ma fiche publique" && net(vue.textContent).includes("Ta fiche sera de nouveau visible par tous les joueurs. Tape le code du compte pour confirmer.") &&
      net(vue.querySelector("label[for=cpAncien] span").textContent) === "Ton code" && net($("cpPriveOuvrirOk").textContent) === "Rendre ma fiche publique" && !!vue.querySelector('[data-cp="connecte"]'), net(vue.textContent));
    $("cpAncien").value = "111111";
    clic($("cpPriveOuvrirOk"));
    await attendre(() => envois.length === 1 && net($("cpMsg").textContent) !== "");
    T("le navigateur transmet le code etire, jamais les chiffres", envois.length === 1 && /\/api\/compte\/prive$/.test(envois[0].url) && envois[0].corps.prive === 0 && envois[0].corps.code === "etire:lea:111111", JSON.stringify(envois));
    T("mauvais code : « Code incorrect. », la fiche reste privee, on reste sur l'ecran", net($("cpMsg").textContent) === "Code incorrect." && w.eval("cp.prive") === 1 && !!$("cpPriveOuvrirOk"), net($("cpMsg").textContent));
    reponse = { s: 200, j: { ok: true, prive: 0 } };
    $("cpAncien").value = "222222";
    clic($("cpPriveOuvrirOk"));
    await attendre(() => !!$("cpPrive") && w.eval("cp.prive") === 0);
    T("bon code : retour a Mon compte, interrupteur eteint, « Ta fiche est de nouveau publique. »", w.eval("cp.prive") === 0 && !!$("cpPrive") && $("cpPrive").getAttribute("aria-checked") === "false" && net($("cpMsg").textContent) === "Ta fiche est de nouveau publique.", net($("cpMsg").textContent));
    envois.length = 0; reponse = { s: 200, j: { ok: true, prive: 1 } };
    clic($("cpPrive"));
    await attendre(() => envois.length === 1 && w.eval("cp.prive") === 1);
    T("la rallumer : un geste, sans code", envois.length === 1 && envois[0].corps.prive === 1 && envois[0].corps.code === undefined && w.eval("cp.prive") === 1 && !$("cpPriveOuvrirOk"), JSON.stringify(envois));
    w.close();

    console.log("--- Les dix langues ---");
    for (const lg of ["en", "es", "pt", "de", "ru", "it", "tr", "pl", "id"]) {
      const w2 = await ouvrir(lg), d2 = w2.document;
      w2.eval("cp={pseudo:'Lea',cle:'lea',pays:'',prive:1,sync:Date.now()};cpVue('priveOuvrir')");
      const titre = net(d2.querySelector("#menuCompteVue h3").textContent), note = net(d2.querySelector("#menuCompteVue .cp-note").textContent);
      w2.eval("cpVue('connecte')");
      const aide = net(d2.getElementById("cpPriveAide").textContent);
      const anglais = ["Make my profile public", "Your profile will be visible", "Turning it off takes"];
      T(lg + " : l'ecran et la phrase sont traduits" + (lg === "en" ? " (anglais d'origine)" : ""), titre.length > 5 && note.length > 20 && (lg === "en" ? titre === anglais[0] : !anglais.some(a => (titre + note + aide).includes(a))) && !/(^|\s)[:;!?]/.test(titre + " " + note), titre + " | " + note);
      w2.close();
    }
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
