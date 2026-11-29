/* Verification automatique de chang64.
   Lancement : node tests/check_lot_compte.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-29, etape 1C du plan « capacite a grandir »,
   deuxieme lot) : LES ECRANS DU COMPTE CHARGES A LA DEMANDE. compte.js ne
   garde que le socle (session, synchronisation, cp, ce que d'autres fichiers
   lisent) ; Mon compte, Meilleurs joueurs, Mes amis, la fiche d'un membre,
   les duels entre membres, la presentation du compte et l'enquete forment le
   lot « compte » (compte_ecrans.js). La page est ouverte comme a une
   premiere visite, sans les lots, avec un vrai chargement des scripts par
   jsdom (voir check_lots.js). On verifie :
   1. un visiteur : la page part sans le lot et ne le demande pas d'elle-meme ;
   2. le menu ouvert : le lot vient en fond, une fois ; ses abonnes prennent
      leur rang ecrit (AIG_ORDRE) ;
   3. une vue du menu ouverte avant le lot (reseau lent) : « Chargement… »,
      puis la vue dessinee par le lot ; « Mes amis » garde son titre ;
   4. un membre connecte : le lot vient quatre secondes apres le demarrage ;
   5. la presentation du compte due : le lot vient, la fenetre s'ouvre ;
      l'enquete du bilan pour un membre : le lot vient ;
   6. lot introuvable : « Pas de connexion » dans la vue, pas de
      presentation (ni comptee), pas de rechargement de la page. */
const fs = require("fs"), path = require("path");
const { JSDOM, VirtualConsole, requestInterceptor } = require("jsdom");
const { lire, SITE } = require("./outils/page_langue.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  ok  " + n); } else { ko++; console.log(" FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const pause = ms => new Promise(r => setTimeout(r, ms));
const ORDRE = require("vm").runInNewContext(fs.readFileSync(path.join(__dirname, "..", "aiguillage.js"), "utf8") + "\nAIG_ORDRE;");

/* La page francaise d'une premiere visite. o.casse : prefixe d'adresse a
   refuser (404) ; o.lent : retard (ms) du lot « compte » ; o.membre : une
   session de compte deja ouverte sur cet appareil. */
function ouvrir(o) {
  o = o || {};
  const demandes = [], erreurs = [];
  const chargeur = requestInterceptor(async request => {
    const p = new URL(request.url).pathname;
    demandes.push(p);
    const f = path.join(SITE, p);
    if (o.lent && p.startsWith("/prog/lot-compte.")) await pause(o.lent);
    if ((o.casse && p.startsWith(o.casse)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("absent", { status: 404 });
    return new Response(fs.readFileSync(f), { headers: { "Content-Type": p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : "application/octet-stream" } });
  });
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => { if (!/Not implemented|Could not load (img|link)/.test(String(e.message))) erreurs.push(String(e.message).slice(0, 200)); });
  vc.on("error", e => erreurs.push(String(e).slice(0, 200)));
  const dom = new JSDOM(lire(path.join(SITE, "fr", "index.html"), { sansLots: true }), {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/fr/",
    resources: { interceptors: [chargeur] }, virtualConsole: vc,
    beforeParse(w) {
      /* Le serveur du compte n'existe pas ici : 404 partout sous /api/. */
      w.fetch = u => {
        const f = path.join(SITE, String(u).replace(/^https?:\/\/[^/]+/, "").split("?")[0]);
        return !/\/api\//.test(String(u)) && fs.existsSync(f)
          ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))) })
          : Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      };
      if (o.membre) w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: "Moi", cle: "moi", version: 1, dev: "abc123", n: 0, sync: 0 }));
      w.__rechargee = 0;
      try { Object.defineProperty(w.location, "reload", { value: () => { w.__rechargee++; } }); } catch (e) {}
    }
  });
  return { w: dom.window, d: dom.window.document, demandes, erreurs, lot: () => demandes.filter(x => x.startsWith("/prog/lot-compte.")).length };
}
const attendre = async (w, cond, ms) => { for (let i = 0; i < (ms || 4000) / 50; i++) { if (w.eval(cond)) return true; await pause(50); } return false; };
const visibles = d => [...d.querySelectorAll("#menuTiroir .tiroir-vue")].filter(v => !v.hidden).map(v => v.id).join();
const net = s => String(s).replace(/[  ]/g, " ").trim();

(async () => {
  console.log("--- 1. Un visiteur : la page part sans les ecrans du compte ---");
  {
    const { w, d, erreurs, lot } = ouvrir();
    await pause(5000);
    const adr = w.eval("LOTS_ADRESSES.compte");
    T("le programme connait l'adresse du lot, avec son empreinte", /^\/prog\/lot-compte\.[0-9a-f]{10}\.js$/.test(adr) && fs.existsSync(path.join(SITE, adr)), adr);
    T("le socle du compte est la (session, synchro, amis, fiche, QR)", ["cpSynchro", "cpDemarrer", "cpaCharger", "cppLire", "cpdCharger", "cpQr", "cpBadge", "cpiDue"].every(f => w.eval("typeof " + f) === "function"));
    T("les ecrans, non (cpVue, cpjVue, cppOuvrir, cpdVue, cpiOuvrir, cpeProposer)", ["cpVue", "cpjVue", "cppOuvrir", "cpdVue", "cpiOuvrir", "cpeProposer"].every(f => w.eval("typeof " + f) === "undefined") && w.eval("lotPret('compte')") === false);
    T("et la page ne les demande pas d'elle-meme, cinq secondes apres le demarrage", lot() === 0, lot());
    T("le QR code du site est dessine (cpQr, au socle)", !!d.querySelector("#siteQr svg"));
    w.eval("setMode('puzzles')"); await pause(300); w.eval("setMode('jouer')"); await pause(300);
    T("toujours pas apres quelques ecrans", lot() === 0);
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));

    console.log("--- 2. Le menu ouvert : le lot vient en fond, une fois ---");
    w.eval("menuOuvrir()");
    T("le lot est demande", lot() === 1 && !!d.querySelector('script[data-lot="compte"]'), lot());
    T("il arrive", await attendre(w, "lotPret('compte')", 4000));
    T("l'accueil du menu ne bouge pas", visibles(d) === "menuAccueil", visibles(d));
    w.eval("menuFermer()"); await pause(400); w.eval("menuOuvrir()"); await pause(200);
    T("rouvrir le menu ne le retelecharge pas", lot() === 1, lot());
    for (const p of ["menu:vue", "menu:fermer", "menu:ouvrir", "menu:point", "compte:vue", "duel:cree", "duel:reponse", "bilan:ouvrir", "badges:verifier", "exercice:fini", "partie:enregistree"]) {
      const vus = w.eval("(AIG_COUCHES[" + JSON.stringify(p) + "]||[]).map(c=>c.nom).join()");
      /* Le lot « coach » n'est pas venu ici : son abonne manque, a sa place. */
      const attendu = ORDRE[p].filter(n => n !== "coach").join();
      T("« " + p + " » : " + vus, vus === attendu, attendu);
    }
    w.eval("menuVue('compte')");
    T("Mon compte se dessine aussitot (le lot est la)", !!d.querySelector("#menuCompteVue button") && visibles(d) === "menuCompteVue", visibles(d));
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 3. Une vue ouverte avant le lot (reseau lent) ---");
  {
    const { w, d, erreurs, lot } = ouvrir({ lent: 1500 });
    await pause(1500);
    const charg = net(w.eval("t('Loading…')"));
    w.eval("menuOuvrir()"); await pause(50);
    d.querySelector("[data-vue-joueurs]").click();
    const v = d.getElementById("menuJoueursVue");
    T("Meilleurs joueurs : la vue s'ouvre sur « " + charg + " »", visibles(d) === "menuJoueursVue" && net(v.textContent) === charg, visibles(d) + " / " + net(v.textContent));
    T("titre et bouton Retour comme une fois le lot venu", net(d.getElementById("menuTitre").textContent) === net(w.eval("t('Top players')")) && !d.getElementById("menuRetour").hidden);
    T("un seul telechargement en route", lot() === 1, lot());
    T("le lot venu, la vue est dessinee par lui", await attendre(w, "!!document.querySelector('#menuJoueursVue .cpj-onglets')", 5000), net(v.textContent).slice(0, 80));
    T("toujours la seule vue montree", visibles(d) === "menuJoueursVue", visibles(d));
    T("Retour ramene a l'accueil du menu", (d.getElementById("menuRetour").click(), visibles(d) === "menuAccueil"), visibles(d));
    w.close();
  }
  {
    const { w, d, erreurs } = ouvrir({ lent: 1500, membre: true });
    await pause(1500);
    w.eval("menuOuvrir()"); await pause(50);
    d.querySelector("[data-vue-amis]").click();
    const titre = net(w.eval("t('My friends')"));
    T("Mes amis, membre connecte : titre « " + titre + " » pendant l'attente", net(d.getElementById("menuTitre").textContent) === titre, d.getElementById("menuTitre").textContent);
    T("le lot venu, l'onglet des amis est choisi et le titre reste", await attendre(w, "!!document.querySelector('#menuJoueursVue [data-cpj=\"amis\"][aria-pressed=\"true\"]')", 5000) && net(d.getElementById("menuTitre").textContent) === titre,
      d.getElementById("menuTitre").textContent);
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }
  {
    const { w, d, erreurs } = ouvrir({ lent: 1500 });
    await pause(1500);
    w.eval("menuOuvrir()"); await pause(50);
    w.eval("menuVue('compte')");
    T("Mon compte : « Chargement… » d'abord", visibles(d) === "menuCompteVue" && net(d.getElementById("menuCompteVue").textContent) === net(w.eval("t('Loading…')")));
    w.eval("menuVue('stats')");
    T("aller ailleurs pendant l'attente : la vue d'attente se cache", visibles(d) === "menuStats", visibles(d));
    await attendre(w, "lotPret('compte')", 5000); await pause(100);
    T("le lot venu ne la rouvre pas par-dessus", visibles(d) === "menuStats", visibles(d));
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 4. Un membre connecte : le lot vient apres le demarrage ---");
  {
    const { w, erreurs, lot } = ouvrir({ membre: true });
    await pause(3000);
    T("pas avant quatre secondes", lot() === 0 && w.eval("!!cp&&cp.pseudo") === "Moi", lot());
    T("puis il vient", await attendre(w, "lotPret('compte')", 4000) && lot() === 1, lot());
    T("la fin d'un duel cree le trouve en place (abonne « compte_duels » de duel:cree)", w.eval("(AIG_COUCHES['duel:cree']||[]).map(c=>c.nom).join()") === "compte_duels");
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 5. La presentation du compte, l'enquete du bilan ---");
  {
    const { w, d, erreurs, lot } = ouvrir();
    await pause(1500);
    w.eval("cpiProposer()");
    T("presentation due : le lot est demande aussitot", lot() === 1, lot());
    T("la fenetre s'ouvre (premiere etape)", await attendre(w, "!document.getElementById('cpInvite').hidden", 6000) && !!d.querySelector("#cpInviteContenu [data-cpi]"));
    T("la fois est comptee", w.eval("cpiEtat().n") === 1, w.eval("JSON.stringify(cpiEtat())"));
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }
  {
    const { w, d, erreurs, lot } = ouvrir();
    await pause(1500);
    const z = d.getElementById("bilanEnquete");
    z.hidden = false;
    w.eval("(AIG_COUCHES['bilan:ouvrir'].find(c=>c.nom==='compte_enquete').apres)({args:[]})");
    T("visiteur : l'enquete se cache, et le lot ne vient pas pour elle", z.hidden && lot() === 0, z.hidden + " / " + lot());
    w.eval("cp={pseudo:'Moi',cle:'moi',version:1,dev:'abc123',n:0,sync:0};(AIG_COUCHES['bilan:ouvrir'].find(c=>c.nom==='compte_enquete').apres)({args:[]})");
    T("membre : le lot vient pour l'enquete", await attendre(w, "lotPret('compte')", 4000) && lot() === 1, lot());
    T("aucune erreur JavaScript", erreurs.length === 0, erreurs.join(" | "));
    w.close();
  }

  console.log("--- 6. Lot introuvable : les replis ---");
  {
    const { w, d, erreurs, lot } = ouvrir({ casse: "/prog/lot-compte." });
    await pause(1500);
    w.eval("menuOuvrir()");
    d.querySelector("[data-vue-defis-membres]").click();
    const msg = net(w.eval("t('No connection. Check your network and try again.')"));
    T("Duels entre membres : « " + msg + " »", await attendre(w, "/" + msg.slice(0, 12).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "/.test(document.getElementById('menuDefisMembresVue').textContent.replace(/[\\u00a0\\u202f]/g,' '))", 4000),
      net(d.getElementById("menuDefisMembresVue").textContent));
    T("titre et Retour en place", net(d.getElementById("menuTitre").textContent) === net(w.eval("t('Member duels')")) && !d.getElementById("menuRetour").hidden);
    d.getElementById("menuRetour").click();
    T("Retour : l'accueil du menu", visibles(d) === "menuAccueil", visibles(d));
    w.eval("cpiProposer()");
    await pause(4500);
    T("presentation : elle ne s'ouvre pas, et la fois n'est pas comptee", d.getElementById("cpInvite").hidden && w.eval("cpiEtat().n") === 0, w.eval("JSON.stringify(cpiEtat())"));
    T("la page ne se recharge pas (secours du programme)", w.eval("__rechargee") === 0, w.eval("__rechargee"));
    T("chaque demande a reessaye", lot() >= 2, lot());
    const autres = erreurs.filter(e => !e.startsWith('Could not load script: "https://chang64.com/prog/lot-compte.'));
    T("aucune autre erreur que le lot manquant (vu " + (erreurs.length - autres.length) + " fois)", autres.length === 0, autres.join(" | "));
    w.close();
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("ERREUR " + (e && e.stack || e)); process.exit(1); });
