/* Verification automatique de chang64.
   Lancement : node tests/check_tournois_ecrans.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Tournois du week-end : les ecrans (2026-11-30, phase 4 ; maquette acceptee
   par Alexandre, design/phase4-tournois-ecrans/, QCM : A partout). Des pages
   francaises et anglaises (jsdom) parlent au VRAI serveur des parties
   (worker-parties/index.js et arene.js) sur le faux Cloudflare, au vrai
   serveur du compte et des classes, sur une base SQLite en memoire. Une seule
   horloge simulee pour les pages et le serveur : un tournoi entier passe en
   quelques secondes.

   Ce que ce test garde :
   - l'interrupteur eteint, RIEN ne se voit du tournoi : ni carte, ni arene,
     ni badge dans la collection, ni entree dans les Nouveautes publiees ;
   - hors du samedi et du dimanche, le serveur n'est meme pas interroge ;
   - la carte en tete de Jouer : compte a rebours, « J'entre » a l'ouverture
     des inscriptions, grisee avec sa phrase pour une fiche privee ou un eleve
     de Classe ;
   - l'arene : inscription, appariement a 17 h, bandeau Tournoi / Rang /
     Points pendant la partie, pas de revanche, « Retour au tournoi », retour
     tout seul a l'arene, classement, pause et reprise, premier coup non joue
     (motif « absence ») ;
   - on n'est apparie que la page du tournoi ouverte : quitter l'arene ferme
     le fil ;
   - la fin : la fenetre de fin avec le podium, puis les badges, a la fin
     seulement (aucune fenetre « Felicitations » pendant le tournoi) ;
   - les dix langues : chaque phrase traduite, la page Confidentialite, la
     nouveaute (en attente tant que l'interrupteur est eteint) ;
   - l'aiguillage : le lot s'abonne a son point, ne remplace aucune fonction. */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");
const { fauxCloudflare } = require("../worker-parties/faux_cloudflare.js");
const { ouvrir, SITE } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const SRC = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(SRC, f), "utf8");
const pause = ms => new Promise(r => setTimeout(r, ms));
const vider = () => new Promise(r => setImmediate(r));
const net = s => String(s || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

/* ---------- Une horloge pour tout le monde ----------
   Le serveur lit Date.now ; chaque page recoit ses minuteurs et sa Date. Rien
   ne s'ecoule tout seul : avancer(ms) fait passer le temps par pas d'une
   demi-seconde, lance les minuteurs echus des pages et les reveils des
   objets du serveur. */
let maintenant = Date.UTC(2026, 10, 30, 9, 0, 0);   /* lundi 30 novembre, 10 h a Paris */
const VraiNow = Date.now;
Date.now = () => maintenant;
let seq = 0;
const minuteurs = new Map();
let faux = null;
function installer(w) {
  const Vraie = w.Date;
  class FausseDate extends Vraie { constructor(...a) { if (a.length) super(...a); else super(maintenant); } static now() { return maintenant; } }
  w.Date = FausseDate;
  try { Object.defineProperty(w.performance, "now", { value: () => maintenant % 1e9, configurable: true }); } catch (e) {}
  w.setTimeout = (f, ms, ...a) => { const id = ++seq; minuteurs.set(id, { t: maintenant + Math.max(0, +ms || 0), f, a, w }); return id; };
  w.setInterval = (f, ms, ...a) => { const id = ++seq, p = Math.max(1, +ms || 0); minuteurs.set(id, { t: maintenant + p, f, a, p, w }); return id; };
  w.clearTimeout = w.clearInterval = id => { minuteurs.delete(id); };
  w.requestAnimationFrame = f => w.setTimeout(() => f(maintenant % 1e9), 16);
  w.cancelAnimationFrame = id => minuteurs.delete(id);
}
async function avancer(ms) {
  const fin = maintenant + ms;
  while (maintenant < fin) {
    const pas = Math.min(fin, maintenant + 500);
    for (;;) {
      let pris = null;
      for (const [id, x] of minuteurs) if (x.t <= pas && (!pris || x.t < pris[1].t)) pris = [id, x];
      if (!pris) break;
      const [id, x] = pris;
      maintenant = Math.max(maintenant, x.t);
      if (x.p) x.t += x.p; else minuteurs.delete(id);
      try { if (typeof x.f === "function") x.f(...x.a); } catch (e) {}
      await vider(); await vider();
    }
    maintenant = pas;
    if (faux) await faux.sonner(maintenant);
    await vider(); await vider();
  }
}
/* Saut d'horloge (de lundi a samedi) : les minuteurs en retard partent une
   fois, au lieu de rattraper cinq jours de battements. */
function sauter(t) { maintenant = t; for (const x of minuteurs.values()) if (x.t < t) x.t = t + (x.p || 0); }
const jusqua = async t => { if (t > maintenant) await avancer(t - maintenant); };
const paris = (j, h, m) => Date.UTC(2026, 11, j, h - 1, m || 0, 0);   /* decembre 2026 : Paris = UTC+1 */

(async () => {
  const dossier = path.join(SRC, "functions", "api");
  const mod = await import(pathToFileURL(path.join(SRC, "worker-parties", "index.js")).href);
  const compte = await import(pathToFileURL(path.join(dossier, "compte", "[[route]].js")).href);
  const groupe = await import(pathToFileURL(path.join(dossier, "groupe", "[[route]].js")).href);
  const tournoi = await import(pathToFileURL(path.join(dossier, "tournoi", "[[route]].js")).href);
  const env = { DB: fausseD1(), TOURNOIS: "0" };
  faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  const sql = (q, ...a) => env.DB.brut.prepare(q).run(...a);
  const un = (q, ...a) => env.DB.brut.prepare(q).all(...a)[0];

  /* Membres poses dans la base, une session chacun. */
  const J = {};
  let numero = 0;
  function membre(pseudo, elo) {
    const jeton = crypto.randomBytes(32).toString("base64url"), id = ++numero;
    sql("INSERT INTO comptes (id, cle, pseudo, pin_hash, secours_hash, cree, vu, elo_blitz, elo_blitz_n) VALUES (?, ?, ?, 'x', 'x', ?, ?, ?, ?)", id, pseudo.toLowerCase(), pseudo, maintenant, maintenant, elo, 30);
    sql("INSERT INTO jetons (hash, compte_id, cree, vu) VALUES (?, ?, ?, ?)", crypto.createHash("sha256").update(jeton).digest("base64url"), id, maintenant, maintenant);
    J[pseudo] = { id, cookie: "__Secure-c64=" + jeton };
  }
  membre("Anna", 1000); membre("Bob", 950); membre("Eve", 900); membre("Tigre", 880); membre("Prof", 870);
  sql("UPDATE comptes SET prive = 1 WHERE id = ?", J.Eve.id);
  const appelAutre = async (m, base, methode, route, corps, qui) => {
    const req = new Request("https://chang64.com/api/" + base + "/" + route, { method: methode, headers: Object.assign({ Origin: "https://chang64.com", Cookie: J[qui].cookie }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined });
    const rep = await m.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    return { s: rep.status, j: await rep.json().catch(() => null) };
  };
  let r = await appelAutre(groupe, "groupe", "POST", "creer", { sorte: 1 }, "Prof");
  r = await appelAutre(groupe, "groupe", "POST", "rejoindre", { code: r.j.code }, "Tigre");
  T("Tigre est eleve d'une Classe (fiche privee verrouillee)", r.s === 201 && un("SELECT prive FROM comptes WHERE id = ?", J.Tigre.id).prive === 1, JSON.stringify(r));

  /* ---------- Une page connectee ----------
   qui : { p } (le pseudo peut changer, pour essayer plusieurs comptes sur
   une meme page). Les fetch vont aux vrais serveurs, les WebSocket au faux
   Cloudflare. */
  const appelsTournoi = [];
  async function page(lang, qui) {
    const w = await ouvrir(lang, {
      attente: 3000,
      avant(w) {
        installer(w);
        w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: qui.p, cle: qui.p.toLowerCase(), version: 1, dev: "test01", n: 0, sync: maintenant }));
        w.fetch = async (u, o) => {
          o = o || {};
          const s = String(u), url = new URL(s, "https://chang64.com/");
          const h = { Origin: "https://chang64.com", Cookie: J[qui.p].cookie };
          if (o.body) h["Content-Type"] = "application/json";
          let rep = null;
          const m = /^\/api\/(compte|groupe|tournoi)\/(.*)$/.exec(url.pathname);
          if (url.pathname.startsWith("/api/partie/")) {
            if (url.pathname === "/api/partie/tournoi") appelsTournoi.push(qui.p + "@" + maintenant);
            rep = await mod.default.fetch(new Request("https://chang64.com" + url.pathname + url.search, { method: o.method || "GET", headers: h, body: o.body }), env);
          } else if (m) {
            const req = new Request("https://chang64.com" + url.pathname + url.search, { method: o.method || "GET", headers: h, body: o.body });
            rep = await ({ compte, groupe, tournoi })[m[1]].onRequest({ request: req, env, params: { route: m[2].split("/") } });
          }
          if (rep) { const texte = await rep.text(); return { ok: rep.status < 300, status: rep.status, headers: rep.headers, json: async () => JSON.parse(texte), text: async () => texte }; }
          const p = path.join(SITE, url.pathname);
          if (fs.existsSync(p) && fs.statSync(p).isFile()) { const texte = fs.readFileSync(p, "utf8"); return { ok: true, status: 200, json: async () => JSON.parse(texte), text: async () => texte }; }
          return { ok: false, status: 404, json: async () => ({}), text: async () => "" };
        };
        /* Le fil : vers l'objet du faux Cloudflare, avec le motif de fermeture. */
        w.WebSocket = class {
          constructor(adresse) {
            this.readyState = 0; this.envois = [];
            const url = new URL(adresse.replace(/^ws/, "http"));
            this.nom = (url.pathname === "/api/partie/tournoi-ws" ? "arene-" : "") + url.searchParams.get("id");
            Promise.resolve().then(async () => {
              const rep = await mod.default.fetch(new Request("https://chang64.com" + url.pathname + url.search, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[qui.p].cookie } }), env);
              if (rep.status !== 101) { this.readyState = 3; if (this.onclose) this.onclose({ code: 1006, reason: "" }); return; }
              const c = this.c = rep.webSocket;
              c.pair.close = function (code, raison) { this.ferme = true; if (this.pair.surFermeture) this.pair.surFermeture(code, raison); };
              c.surMessage = m => { if (this.onmessage) this.onmessage({ data: m }); };
              c.surFermeture = (code, raison) => { if (this.readyState === 3) return; this.readyState = 3; if (this.onclose) this.onclose({ code: code || 1006, reason: raison || "" }); };
              this.readyState = 1;
              if (this.onopen) this.onopen();
              for (const m of c.recus) if (this.onmessage) this.onmessage({ data: m });
            });
          }
          send(m) { if (m === "ping" || !this.c) return; this.envois.push(m); faux.envoyer(this.nom, this.c, m); }
          close() { if (this.readyState === 3) return; this.readyState = 3; if (this.c) faux.quitter(this.nom, this.c); }
        };
      }
    });
    w.qui = qui;
    /* Les let et const de premier niveau de la page ne sont pas des proprietes
       de window : on les lit par eval, sous le meme nom. */
    for (const n of ["TN", "BADGES", "mode", "directE", "directId", "directF"]) Object.defineProperty(w, n, { get: () => w.eval(n), configurable: true });
    return w;
  }
  const carte = w => w.document.getElementById("tnCarte");
  const carteTexte = w => net(carte(w).textContent);
  const carteVisible = w => !!carte(w) && !carte(w).classList.contains("hide");
  const arene = w => net(w.document.getElementById("pane-tournoi").textContent);
  /* La fenetre « Felicitations » ouverte au chargement (badges du compte rattrapes) : fermee en entier. */
  const fermerBravo = async w => { for (let i = 0; i < 8; i++) { const b = w.document.getElementById("bravo"); if (b && !b.hidden) { w.bravoFermer(); await avancer(800); } } };

  /* ---------- Le lot et l'aiguillage ---------- */
  console.log("--- Le lot et l'aiguillage ---");
  const ORDRE = require("vm").runInNewContext(lire("aiguillage.js") + "\nAIG_ORDRE;");
  T("« tournoi » a son rang pour le point « ecran »", (ORDRE.ecran || []).includes("tournoi"));
  const LOTS = require("../lots_build.js").LOTS;
  /* Depuis le 01/12, « Mes tournois » (mes_tournois.js) voyage dans le meme lot. */
  T("tournoi_ecrans.js est le lot « tournoi » (avec mes_tournois.js)", JSON.stringify((LOTS.find(l => l[0] === "tournoi") || [])[1]) === JSON.stringify(["tournoi_ecrans.js", "mes_tournois.js"]));
  T("la porte d'entree (tournoi.js) part avec le demarrage, apres jouer.js", /\["jouer",[^\n]*\n[^\n]*\n\s*\["tournoi", fs\.readFileSync\(path\.join\(__dirname, "tournoi\.js"\)/.test(lire("badges_build.js")));
  const SRC_TN = lire("tournoi_ecrans.js").replace(/\/\*[\s\S]*?\*\//g, "");
  T("le lot ne remplace aucune fonction (pas d'enveloppe)", !/\b[A-Za-z_$][\w$]*\s*=\s*function\s*\(/.test(SRC_TN) && !/window\[[^\]]+\]\s*=/.test(SRC_TN));
  T("seuls trois gestes partent vers l'arene, sans texte libre", [...SRC_TN.matchAll(/tnEnvoyer\(\{([^}]*)\}\)/g)].every(m => /^ t: (a|"sortir") $/.test(m[1])) && /a === "pause" \|\| a === "reprise"/.test(SRC_TN));
  T("les comptes a rebours se calculent contre l'heure du serveur", /tnMaintenant\(\) \{ return Date\.now\(\) \+ TN\.ecart; \}/.test(SRC_TN) && /TN\.ecart = d\.h - Date\.now\(\)/.test(SRC_TN));

  /* ---------- Hors du week-end ---------- */
  console.log("--- Lundi : rien ---");
  const A = await page("fr", { p: "Anna" });
  A.setMode("jouer"); await avancer(3000);
  T("lundi : pas de carte du tournoi", !carteVisible(A));
  T("lundi : le serveur des tournois n'est pas interroge", appelsTournoi.length === 0, appelsTournoi.join());

  /* ---------- Interrupteur eteint ---------- */
  console.log("--- Interrupteur eteint ---");
  sauter(paris(5, 16, 40));
  A.setMode("home"); A.setMode("jouer"); await avancer(1500);
  T("samedi, interrupteur eteint : la question est posee au serveur", appelsTournoi.length === 1);
  /* La carte cachee garde son nom d attente (« Tournoi », 2026-12-07, pour les
     lecteurs d ecran et WAVE) : rien d autre n y est dessine. */
  T("...et rien ne se voit : ni carte...", !carteVisible(A) && /^(Tournoi|Tournament)?$/.test(net(carte(A).textContent)), net(carte(A).textContent));
  T("...ni arene...", arene(A) === "" && A.document.getElementById("pane-tournoi").classList.contains("hide"));
  T("...ni badge des tournois dans la collection", !A.BADGES.filter(A.bxVisible).some(b => b.f === "tournois") && A.BADGES.filter(b => b.f === "tournois").length === 4);
  T("...ni bandeau au-dessus de l'echiquier", A.document.getElementById("tnBandeau").classList.contains("hide"));
  const nvPubliees = CODES.map(l => JSON.parse(fs.readFileSync(path.join(SITE, "data", "nouveautes-" + l + ".json"), "utf8")));
  T("...ni nouveaute publiee (l'entree attend l'interrupteur)", nvPubliees.every(l => !l.some(x => /tourn|Turnier|турнир|turniej|torneo|torneio|turnuva|turnamen/i.test(x.t))));
  T("...et Mes badges ne gardent aucune trace de tournoi", !A.bxEtat().c.tournois);

  /* ---------- La carte ---------- */
  console.log("--- La carte dans Jouer ---");
  env.TOURNOIS = "1";
  A.TN.lu = 0;
  A.setMode("home"); A.setMode("jouer"); await avancer(1500);
  T("samedi 16 h 40, interrupteur allume : la carte est la, en tete de Jouer", carteVisible(A) && carte(A).parentElement.firstElementChild === carte(A) && !!carte(A).closest("#pane-jouer"));
  T("titre, cadence et compte a rebours", /^Tournoi du samedi/.test(net(carte(A).textContent)) && /30 min \| Blitz 5\+3/.test(net(carte(A).textContent)) && !/·/.test(carte(A).textContent) && /Commence dans (19:5\d|20:00)/.test(carteTexte(A)), carteTexte(A));
  const avantCompte = carteTexte(A).match(/Commence dans (\d+):(\d\d)/), noeud = carte(A).querySelector("[data-tn-fin]");
  T("avant les inscriptions : les regles, et l'heure d'ouverture", /Inscription 10 minutes avant/.test(net(carte(A).textContent)) && /Les règles →/.test(net(carte(A).textContent)));
  T("le picto de 56 px (pion et coupe) dans son carre", !!carte(A).querySelector(".picto.grand svg"));
  /* Bug vu par Alexandre le 7/12 : la coupe etait posee par-dessus le globe d'« En ligne », qui restait dessous. */
  { const P = require("../pictos_build.js"), s = carte(A).querySelector(".picto.grand svg").innerHTML.replace(/"/g, "'"), coupe = fs.readFileSync(path.join(SRC, "tournoi_ecrans.js"), "utf8").split('const TN_COUPE = "')[1].split('"')[0];
    T("le picto des tournois : un pion et la coupe, plus aucun globe dessous", s.includes(coupe) && !s.includes(P.GLOBE_LANGUE) && s.split(coupe).length === 2 && s.includes("translate(11.31 -14.877) scale(0.378)"), s.slice(0, 120)); }
  await avancer(2000);
  { const apres = carteTexte(A).match(/Commence dans (\d+):(\d\d)/), s = m => +m[1] * 60 + +m[2];
    T("le compte a rebours avance de 2 secondes, sans redessiner la carte", apres && s(avantCompte) - s(apres) === 2 && carte(A).querySelector("[data-tn-fin]") === noeud, carteTexte(A)); }
  T("les badges des tournois apparaissent dans la collection", A.BADGES.filter(A.bxVisible).filter(b => b.f === "tournois").length === 4 && !!A.bxEtat().c.tournois);
  carte(A).click(); await avancer(500);
  T("un appui avant 16 h 50 montre les regles, sans entrer", A.mode === "tournoi" && /avant la première partie/.test(arene(A)) && /Inscription à partir de/.test(arene(A)) && !A.tnFilOuvert(), arene(A));
  T("l'infobulle dit les regles (2 points, 30 secondes, la pendule)", /victoire 2 points, nulle 1, défaite 0/.test(net(A.document.getElementById("tnRegles").textContent)) && /30 secondes/.test(net(A.document.getElementById("tnRegles").textContent)));

  A.setMode("jouer"); await avancer(300);

  /* ---------- Fermee : fiche privee, eleve de Classe ---------- */
  console.log("--- Fermee aux fiches privees et aux eleves ---");
  const quiC = { p: "Eve" };
  const C = await page("fr", quiC);
  C.setMode("jouer"); await avancer(1500);
  T("fiche privee : carte grisee, avec sa phrase, sans « J'entre »", carteVisible(C) && carte(C).classList.contains("verrou") && /Ta fiche privée les ferme/.test(net(carte(C).textContent)) && !/J'entre/.test(carte(C).textContent), net(carte(C).textContent));
  carte(C).click(); await avancer(300);
  T("...et l'appui ne mene nulle part", C.mode === "jouer");
  quiC.p = "Tigre"; C.TN.lu = 0;
  C.setMode("home"); C.setMode("jouer"); await avancer(1500);
  T("eleve d'une Classe : carte grisee, « Fermé tant que tu es dans une classe »", carte(C).classList.contains("verrou") && /Fermé tant que tu es dans une classe/.test(net(carte(C).textContent)), net(carte(C).textContent));

  /* ---------- S'inscrire ---------- */
  console.log("--- L'inscription ---");
  await jusqua(paris(5, 16, 51));
  A.setMode("home"); A.setMode("jouer"); await avancer(1500);
  T("16 h 51 : « J'entre → »", /J'entre →/.test(carteTexte(A)) && /Commence dans [89]:/.test(carteTexte(A)), net(carte(A).textContent));
  carte(A).click(); await avancer(1500);
  T("Anna entre : l'arene, le compte a rebours, 1 joueur", A.mode === "tournoi" && A.tnFilOuvert() && /avant la première partie/.test(arene(A)) && /1 joueur/.test(arene(A)), arene(A));
  T("l'adresse dit #tournoi : une page rechargee revient a l'arene (essai du 5/12)", A.location.hash === "#tournoi", A.location.hash);
  T("Garde cette page ouverte, et « Sortir du tournoi »", /Garde cette page ouverte/.test(arene(A)) && /Sortir du tournoi/.test(arene(A)));
  const B = await page("en", { p: "Bob" });
  B.setMode("jouer"); await avancer(1500);
  T("Bob (en anglais) : « Saturday tournament », « Join → »", /Saturday tournament/.test(carteTexte(B)) && /Join →/.test(carteTexte(B)), net(carte(B).textContent));
  await fermerBravo(A); await fermerBravo(B);
  T("(les fenetres « Felicitations » du chargement sont fermees)", A.document.getElementById("bravo").hidden && B.document.getElementById("bravo").hidden);
  carte(B).click(); await avancer(2500);
  T("Bob entre ; Anna voit « 2 joueurs »", B.tnFilOuvert() && /2 joueurs/.test(arene(A)), arene(A));

  /* ---------- 17 h : la premiere partie ---------- */
  console.log("--- La partie ---");
  await jusqua(paris(5, 17, 0) + 4000);
  const id1 = A.TN.partie;
  T("17 h : Anna et Bob sont apparies, l'ecran de partie s'ouvre tout seul", A.mode === "friend" && B.mode === "friend" && !!id1 && A.directId === id1 && B.directId === id1, A.mode + " " + B.mode + " " + id1);
  await avancer(1000);
  T("la partie porte le tournoi (ar)", !!A.directE && A.directE.ar === "2026-12-05-17");
  const bandeau = A.document.getElementById("tnBandeau");
  T("le bandeau Tournoi / Rang / Points est au-dessus de l'echiquier", !bandeau.classList.contains("hide") && /Tournoi/.test(bandeau.textContent) && /Rang/.test(bandeau.textContent) && /Points/.test(bandeau.textContent) && bandeau.nextElementSibling.id === "clockTop", net(bandeau.textContent));
  T("...avec le temps restant du tournoi (30 minutes)", /^(29|30):\d\d/.test(net(bandeau.querySelector("b").textContent)), net(bandeau.textContent));
  T("premiers coups : 30 secondes, pas une minute", /30 secondes/.test(A.document.getElementById("directStatus").textContent), A.document.getElementById("directStatus").textContent);
  T("le fil de l'arene reste ouvert pendant la partie", A.tnFilOuvert() && B.tnFilOuvert());
  T("pendant la partie, l'adresse est celle de la partie (#partie=)", A.location.hash === "#partie=" + id1, A.location.hash);
  T("pendant les premiers coups, jamais « Ton adversaire s'est absenté » (sa page met quelques secondes a s'ouvrir)", lire("direct_ecran.js").includes('!e.la[autre] && !directEstCorr() && e.phase !== "debut") directDire(t("Your opponent is away'));
  /* Bob abandonne. */
  /* Deux coups (une partie de moins de deux coups ne compte ni pour l'Elo
     ni pour les badges), puis Bob abandonne. */
  const blancs = A.directE.moi === "b" ? A : B, noirs = blancs === A ? B : A;
  blancs.directF.coup("e2e4"); await avancer(600);
  noirs.directF.coup("e7e5"); await avancer(600);
  T("les deux premiers coups sont joues", A.directE.coups.length === 2, JSON.stringify(A.directE.coups));
  B.directF.abandon(); await avancer(1500);
  T("fin : pas de « Revanche »", A.document.getElementById("btnDirectRevanche").classList.contains("hide"));
  T("le bandeau de fin propose « Retour au tournoi »", net(A.document.getElementById("resultNew").textContent) === "Retour au tournoi" && net(B.document.getElementById("resultNew").textContent) === "Back to the tournament", A.document.getElementById("resultNew").textContent + " / " + B.document.getElementById("resultNew").textContent);
  T("aucune fenetre « Felicitations » pendant le tournoi (badges notes, pas annonces)", A.document.getElementById("bravo").hidden && !!A.bxEtat().f.mp_victoire, net(A.document.getElementById("bravo").textContent).slice(0, 160) + " | " + JSON.stringify(A.eval("prog").badges.slice(-6)));
  await avancer(3000);
  T("3 secondes plus tard, retour tout seul a l'arene", A.mode === "tournoi" && B.mode === "tournoi", A.mode + " " + B.mode);
  T("l'arene : Reste / Rang / Points, Anna 1re avec 2 points", /Restant/.test(arene(A)) && /Rang/.test(arene(A)) && A.TN.m.moi.pts === 2 && A.TN.m.moi.rang === 1, arene(A));
  T("le classement : Anna 2 pts, Bob 0 pt, ma ligne marquee", /Classement/.test(arene(A)) && /Anna \(Toi\)/.test(arene(A)) && /2 pts/.test(arene(A)) && /0 pt/.test(arene(A)) && !!A.document.querySelector(".tn-liste .cpj-moi"), arene(A));
  T("de retour a l'arene, l'adresse redit #tournoi", A.location.hash === "#tournoi", A.location.hash);
  /* Ce que fait une page rechargee sur #tournoi (notifs.js, au chargement) :
     tnAllerAuTournoi rouvre l'arene du tournoi en cours, pas l'accueil. */
  A.setMode("jouer"); await avancer(200);
  T("en quittant l'arene, l'adresse perd #tournoi", A.location.hash === "", A.location.hash);
  A.tnAllerAuTournoi(); await avancer(1000);
  T("#tournoi au chargement, tournoi en cours : retour a l'arene, fil rouvert", A.mode === "tournoi" && A.tnFilOuvert() && A.location.hash === "#tournoi", A.mode + " " + A.location.hash);
  T("notifs.js lit bien #tournoi au chargement", /location\.hash === "#tournoi"/.test(lire("notifs.js")) && /tnAllerAuTournoi\(\); return;/.test(lire("notifs.js")));
  { const attente = jeu => net(A.eval("(() => { const m = TN.m; TN.m = Object.assign({}, m, { jeu: " + jeu + ", moi: Object.assign({}, m.moi, { libre: 0, partie: '', pause: 0 }) }); try { return tnAreneHtml(); } finally { TN.m = m; } })()").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " "));
    T("en attente sans partie en cours : « On cherche ton adversaire… », sans « bientôt finir » (essai du 5/12)", /On cherche ton adversaire…/.test(attente(0)) && !/bientôt finir/.test(attente(0)), net(attente(0).replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ")).slice(0, 300) + " | phase=" + A.TN.m.phase + " moi=" + JSON.stringify(A.TN.m.moi));
    T("...avec une partie en cours : « Les parties en cours vont bientôt finir. »", /On cherche ton adversaire… Les parties en cours vont bientôt finir./.test(attente(1))); }
  T("« avant ta prochaine partie » et « Faire une pause »", /avant ta prochaine partie|On cherche ton adversaire/.test(arene(A)) && /Faire une pause/.test(arene(A)), arene(A));

  /* Pause et reprise. */
  A.document.querySelector('[data-tn="pause"]').click(); await avancer(2500);
  T("Faire une pause : « Tu es en pause », « Reprendre »", /Tu es en pause : tu n'es pas apparié/.test(arene(A)) && /Reprendre/.test(arene(A)), arene(A));
  A.document.querySelector('[data-tn="reprise"]').click(); await avancer(2500);
  T("Reprendre : de nouveau apparie", A.TN.m.moi.pause === 0 && /Faire une pause/.test(arene(A)), arene(A));

  /* Quitter l'arene ferme le fil ; y revenir le rouvre. */
  A.setMode("puzzles"); await avancer(1500);
  T("quitter l'arene pour Resoudre ferme le fil (plus d'appariement)", !A.tnFilOuvert());
  A.setMode("jouer"); await avancer(1500);
  T("la carte dit « En cours, encore 2x:xx » et « Retour au tournoi → »", /Retour au tournoi →/.test(carteTexte(A)) && /En cours, encore 2\d:\d\d, 2 joueurs/.test(carteTexte(A)), carteTexte(A));
  carte(A).click(); await avancer(1500);
  T("...et rouvre le fil", A.mode === "tournoi" && A.tnFilOuvert());

  /* Deuxieme partie (ils ne sont que deux : apres 20 secondes), premier coup jamais joue. */
  for (let i = 0; i < 60 && !(A.TN.partie !== id1 && A.mode === "friend"); i++) await avancer(1000);
  T("ils ne sont que deux : une nouvelle partie part apres 20 secondes", A.mode === "friend" && A.TN.partie !== id1 && B.directId === A.TN.partie, A.mode);
  await avancer(32000);
  const st = A.directE && A.directE.phase === "fin" ? net(A.document.getElementById("directStatus").textContent) + " " + net(A.document.getElementById("resultSub").textContent) : "";
  const stB = net(B.document.getElementById("resultSub").textContent);
  T("premier coup non joue en 30 secondes : la phrase « absence »", A.directE && A.directE.fin && A.directE.fin.m === "absence" &&
    (/n'as pas joué ton premier coup à temps|n'a pas joué son premier coup à temps/.test(st)) && /did not play (your|the) first move in time/.test(stB), st + " / " + stB);
  await avancer(4000);

  /* ---------- La fin ---------- */
  console.log("--- La fin du tournoi ---");
  /* Chacun se met en pause pour que plus rien ne commence ; le tournoi va a son terme. */
  for (const w of [A, B]) { if (w.mode !== "tournoi") { w.tnRetour(); await avancer(500); } }
  await avancer(2500);
  for (const w of [A, B]) { const b = w.document.querySelector('[data-tn="pause"]'); if (b) b.click(); await avancer(2500); }
  await jusqua(paris(5, 17, 30) + 10000);
  for (let i = 0; i < 30 && !(A.TN.m && A.TN.m.garde); i++) await avancer(2000);
  const duel = A.document.getElementById("duel");
  const fin = net(A.document.getElementById("duelContenu").textContent);
  T("classement arrete : la fenetre de fin s'ouvre", !duel.hidden && /Tournoi du samedi terminé/.test(fin), fin);
  T("le rang, les victoires, nulles, defaites et points, separes par des virgules", /1er sur 2/.test(fin) && /\d+ victoires?, \d+ nulles?, \d+ défaites?, \d+ points?/.test(fin), fin);
  T("le podium : les marches, la medaille d'or au premier", A.document.querySelectorAll("#duelContenu .tn-marche").length === 3 && /Anna/.test(net(A.document.querySelector("#duelContenu .tn-marche.m1").textContent)), net(A.document.querySelector("#duelContenu .tn-podium").textContent));
  /* Les trois medailles du podium : la piece et son rang (choix d'Alexandre, planche 27 de la refonte, 2026-12-06).
     Avant, les trois portaient le « 1-0 » de mp_victoire, repeint dans chaque metal. */
  {
    const MD = require("../badges-medailles.json"), METAUX = ["or", "argent", "bronze"], pod = METAUX.map(m => MD["_podium_" + m]);
    const noyau = s => s.replace(/<g data-cale="1"[^>]*>/, "").replace(/ transform="[^"]*"/g, "");
    T("podium : une medaille par metal, hors collection (_podium_or, _podium_argent, _podium_bronze)", pod.every((p, i) => Array.isArray(p) && p[0] === METAUX[i] && typeof p[1] === "string"), JSON.stringify(pod.map(p => p && p[0])));
    T("podium : chaque medaille porte une piece et son rang en petit dessin", pod.every(p => p && (p[1].match(/data-sujet="1"/g) || []).length === 1 && (p[1].match(/data-accent="1"/g) || []).length === 1 && /paint-order="stroke"/.test(p[1])));
    T("podium : trois dessins differents, et aucun n'est celui d'une medaille de la collection", new Set(pod.map(p => p && noyau(p[1]))).size === 3 &&
      Object.keys(MD).every(k => /^_podium_/.test(k) || !Array.isArray(MD[k]) || pod.every(p => noyau(MD[k][1]) !== noyau(p[1]))));
    const src = lire("tournoi_ecrans.js"), corps = src.slice(src.indexOf("function tnMetaux()"), src.indexOf("/* ---------- Tournoi de classe : la vue de l'enseignant"));
    T("podium : tnMetaux pose ces medailles et ne repeint plus mp_victoire", corps.includes('"_podium_" + e.dataset.metal') && !corps.includes("mp_victoire") && !corps.includes("md[0] ="), corps.slice(0, 300));
    for (let i = 0; i < 10 && !A.document.querySelector("#duelContenu .tn-metal svg"); i++) await avancer(500);
    const graves = [...A.document.querySelectorAll("#duelContenu .tn-metal")].map(e => [e.dataset.metal, (e.querySelector("svg") || { getAttribute: () => "" }).getAttribute("class"), e.innerHTML.includes('data-accent="1"')]);
    T("podium, dans la fenetre de fin : la medaille de chaque marche est gravee dans son metal, avec son petit dessin", graves.length >= 1 && graves.every(g => g[1] === "bx-medaille bx-" + g[0] && g[2]), JSON.stringify(graves));
    T("podium : mp_victoire garde son metal", MD.mp_victoire[0] === "bronze" && A.eval("bxMedailles").mp_victoire[0] === "bronze");
  }
  T("Elo Blitz avant → apres, et le nombre de parties", /Elo Blitz/.test(fin) && /→/.test(fin) && /Parties/.test(fin));
  T("« Revoir mes parties » et « Fermer »", /Revoir mes parties/.test(fin) && /Fermer/.test(fin));
  T("les resultats sont gardes : le badge « Premier tournoi » est note", !!A.bxEtat().f.tn_1 && !!B.bxEtat().f.tn_1);
  T("...mais la fenetre « Felicitations » attend la fin de la fenetre de fin", A.document.getElementById("bravo").hidden);
  A.document.querySelector('[data-tn-fin="fermer"]').click(); await avancer(1500);
  T("fenetre de fin fermee : « Felicitations » s'ouvre, juste apres", !A.document.getElementById("bravo").hidden && duel.hidden);
  await fermerBravo(A);
  T("Anna a gagne le tournoi, mais 2 joueurs classes : pas de « Vainqueur » (seuil de 4)", !A.bxEtat().f.tn_vainqueur && !A.bxEtat().f.tn_podium);
  T("la base garde le tournoi (2 joueurs)", un("SELECT joueurs FROM tournois WHERE id = '2026-12-05-17'").joueurs === 2);
  A.setMode("home"); A.TN.lu = 0; A.setMode("jouer"); await avancer(1500);
  T("apres la fin : la carte du tournoi d'aujourd'hui, « Le tournoi est terminé », « Voir le classement → »", /Voir le classement →/.test(carteTexte(A)) && /Le tournoi est terminé/.test(carteTexte(A)), carteTexte(A));

  /* ---------- Dix langues ---------- */
  console.log("--- Dix langues ---");
  const DICTS = {}; for (const l of CODES) if (l !== "en") DICTS[l] = require("../langues/" + l + "/app.js");
  const cles = new Set();
  const tout = lire("tournoi_ecrans.js");
  for (const m of tout.matchAll(/\b(?:t|tnE)\(\s*"((?:[^"\\]|\\.)*)"/g)) cles.add(m[1]);
  for (const m of tout.matchAll(/\? "([^"]+)" : "([^"]+)"/g)) { if (/[A-Z]/.test(m[1][0]) || /^\{/.test(m[1])) { cles.add(m[1]); cles.add(m[2]); } }
  for (const m of tout.matchAll(/(?:tnBouton\("\w+", |tnAttente\([^,]+, )"([^"]+)"/g)) cles.add(m[1]);
  for (const m of tout.matchAll(/R = \{([\s\S]*?)\};/g)) for (const x of m[1].matchAll(/: "([^"]+)"/g)) cles.add(x[1]);
  for (const k of ["Tournament", "Rank", "Points", "Left", "The first move was not played in time.", "{name} did not play the first move in time.", "You did not play your first move in time.",
    "First moves: each player has 30 seconds to play, then the clocks start.", "Back to the tournament"]) cles.add(k);
  const manquent = [];
  for (const l in DICTS) for (const k of cles) if (!(k in DICTS[l])) manquent.push(l + " : " + k);
  T("chaque phrase des ecrans est traduite dans les 9 autres langues (" + cles.size + " phrases)", manquent.length === 0, manquent.slice(0, 8).join(" | "));
  T("le russe et le polonais ont leurs pluriels", typeof DICTS.ru["{n} players"] === "object" && typeof DICTS.pl["{n} wins"] === "object");
  const DEB = /^[\s  ]*[:;!?]/;
  T("jamais « : ; ! ? » seul au debut d'une phrase traduite", ![...cles].some(k => Object.values(DICTS).some(d => typeof d[k] === "string" && DEB.test(d[k]))));
  const priv = { en: require("../legal_en.json").privacy };
  for (const l in DICTS) priv[l] = DICTS[l]["@privacy"];
  const MOT = { en: "weekend tournament", fr: "tournoi du week-end", es: "torneo de fin de semana", pt: "torneio de fim de semana", de: "Wochenendturnier", ru: "турнире выходного дня", it: "torneo del fine settimana", tr: "hafta sonu turnuvasına", pl: "turnieju weekendowego", id: "turnamen akhir pekan" };
  T("Confidentialite : un paragraphe sur les tournois, dans les dix langues", CODES.every(l => priv[l].includes(MOT[l])), CODES.filter(l => !priv[l].includes(MOT[l])).join());
  T("...et, pour les parents : fermes aux fiches privees et aux eleves", CODES.every(l => (priv[l].match(/<p>[^<]*<\/p>/g) || []).filter(p => /tourn|Turnier|турнир|turniej|turnuva|turnamen|torne/i.test(p)).length >= 2));
  const nv = require("../nouveautes.json").find(n => n.en[0] === "Weekend tournaments") || { en: [] };
  T("Nouveautes : l'entree des tournois existe, dans les dix langues", nv.en[0] === "Weekend tournaments" && CODES.every(l => Array.isArray(nv[l]) && nv[l].length === 2 && nv[l][1].length > 80));
  T("...et elle attend l'interrupteur (champ « attend »), donc n'est pas publiee", nv.attend === "tournois" && /filter\(n => !n\.attend\)/.test(lire("badges_build.js")));
  const TX = CODES.filter(l => l !== "fr").map(l => require("../badges-textes/" + l + ".json"));
  T("les 4 badges : textes dans les 9 autres langues, famille nommee, medailles dessinees", TX.every(x => ["tn_1", "tn_10", "tn_podium", "tn_vainqueur"].every(k => Array.isArray(x[k]) && x[k].length === 3)) &&
    [...TX, require("../badges-textes/fr.json")].every(x => x._ui["famille:tournois"]) && ["tn_1", "tn_10", "tn_podium", "tn_vainqueur"].every(k => Array.isArray(require("../badges-medailles.json")[k])));

  for (const w of [A, B, C]) { try { w.close(); } catch (e) {} }
  Date.now = VraiNow;
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
