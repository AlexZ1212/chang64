/* Verification automatique de chang64.
   Lancement : node tests/check_tournoi_classe_ecrans.js   (site construit)

   Tournoi de classe : les ecrans et les routes du site (2026-12, phase 4,
   chantier 33 ; QCM d'Alexandre du 01/12, « A partout »). De vraies pages
   (jsdom, site construit), les vrais serveurs (compte, classes, tournois) et
   le serveur des parties sur un faux Cloudflare, une horloge commune. Une
   classe joue un tournoi un mercredi : l'enseignant le lance, le suit,
   le montre en grand et le termine ; deux eleves y jouent.

   Ce que ce test garde :
   - l'interrupteur eteint : l'enseignant ne voit pas « Nouveau tournoi » ;
   - « Nouveau tournoi » : debut, cadence, duree ; l'annonce arrive dans le
     tableau de la classe (Suivre, Annuler) ;
   - l'eleve le trouve a trois endroits : le point du menu, la carte de
     Jouer, la rubrique « Tournoi » de « Ma classe » ;
   - l'arene porte le nom et la cadence du tournoi de classe ;
   - l'enseignant regarde sans jouer : qui est entre, tout le classement,
     « Montrer en grand », « Terminer maintenant » en deux appuis ;
   - a la fin : la fenetre de fin de l'eleve, le podium de l'enseignant ;
   - le classement d'un tournoi passe n'est lu que par la classe et son
     enseignant, fiches privees comprises ; « Mes tournois » le compte ;
   - quitter la classe emporte son resultat ; supprimer la classe emporte
     ses tournois ;
   - dix langues : chaque phrase, la page Confidentialite, la nouveaute (en
     attente), les deux badges qui ne disent plus « du week-end ». */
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
let maintenant = Date.UTC(2026, 11, 2, 13, 0, 0);   /* mercredi 2 decembre, 14 h a Paris */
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
  const appelAutre = async (m, base, methode, route, corps, qui) => {
    const req = new Request("https://chang64.com/api/" + base + "/" + route, { method: methode, headers: Object.assign({ Origin: "https://chang64.com", Cookie: J[qui].cookie }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined });
    const rep = await m.onRequest({ request: req, env, params: { route: route.split("?")[0].split("/") } });
    return { s: rep.status, j: await rep.json().catch(() => null) };
  };
  /* ---------- La classe ---------- */
  membre("Prof", 1200); membre("Anna", 1000); membre("Bob", 950); membre("Cleo", 900); membre("Hors", 990);
  const api = (base, methode, route, corps, qui) => appelAutre(({ groupe, tournoi, compte })[base], base, methode, route, corps, qui);
  let r = await api("groupe", "POST", "creer", { sorte: 1 }, "Prof");
  const G = r.j.id, CODE = r.j.code;
  for (const p of ["Anna", "Bob", "Cleo"]) await api("groupe", "POST", "rejoindre", { code: CODE }, p);
  T("une Classe de 3 eleves, tous en fiche privee", un("SELECT COUNT(*) AS n FROM groupes_membres WHERE groupe_id = ?", G).n === 3 && un("SELECT COUNT(*) AS n FROM comptes WHERE prive = 1").n === 3);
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
    for (const n of ["TN", "BADGES", "mode", "directE", "directId", "directF", "cp", "clTn"]) Object.defineProperty(w, n, { get: () => w.eval(n), configurable: true });
    return w;
  }
  const carte = w => w.document.getElementById("tnCarte");
  const carteTexte = w => net(carte(w).textContent);
  const carteVisible = w => !!carte(w) && !carte(w).classList.contains("hide");
  const arene = w => net(w.document.getElementById("pane-tournoi").textContent);
  /* La fenetre « Felicitations » ouverte au chargement (badges du compte rattrapes) : fermee en entier. */
  const fermerBravo = async w => { for (let i = 0; i < 8; i++) { const b = w.document.getElementById("bravo"); if (b && !b.hidden) { w.bravoFermer(); await avancer(800); } } };
  const clic = (w, sel) => { const e = w.document.querySelector(sel); if (!e) throw new Error("introuvable : " + sel); e.click(); };
  const vue = w => net(w.document.getElementById("menuClassesVue").textContent);
  const existe = (w, sel) => !!w.document.querySelector(sel);
  const garde = (nom, cle) => { const o = faux.objets.get(nom), x = o && o.donnees.get(cle); return x ? JSON.parse(x) : null; };
  /* Sur le vrai site, le lot « compte » arrive quatre secondes apres le demarrage d'un membre connecte et lit
     alors la liste de ses classes (classes_ecrans.js, derniere ligne). Ici le lot est deja dans la page : on la lit. */
  async function arrivee(w) { w.clOublier(); await w.clListeCharger(true); await avancer(500); }
  async function tableau(w) { w.menuOuvrir(); w.menuVue("classes"); await avancer(600); w.clVue("tableau", G); await avancer(900); }
  async function maClasse(w) { w.clOublier(); w.menuOuvrir(); w.menuVue("maClasse"); await avancer(1500); }

  /* ---------- L'enseignant lance ---------- */
  console.log("--- L'enseignant lance ---");
  const P = await page("fr", { p: "Prof" });
  await avancer(5000); await arrivee(P); await fermerBravo(P);
  await tableau(P);
  T("interrupteur eteint : pas de rubrique « Tournoi » dans le tableau de la classe", !existe(P, '#menuClassesVue [data-cl="tnNouveau"]') && /Nouvelle épreuve/.test(vue(P)), vue(P).slice(0, 200));
  env.TOURNOIS = "1"; P.eval("clTnOuvert = null");
  await tableau(P);
  T("ouvert : la rubrique « Tournoi » et « Nouveau tournoi », au-dessus des epreuves", existe(P, '#menuClassesVue [data-cl="tnNouveau"]') && vue(P).indexOf("Nouveau tournoi") < vue(P).indexOf("Nouvelle épreuve"), vue(P).slice(-400));
  clic(P, '#menuClassesVue [data-cl="tnNouveau"]'); await avancer(400);
  T("« Nouveau tournoi » : debut, cadence, duree", /Maintenant/.test(vue(P)) && /À une heure choisie/.test(vue(P)) && /Blitz 3\+2/.test(vue(P)) && /Rapide 10\+5/.test(vue(P)) && /45 min/.test(vue(P)) && /Seuls les élèves de la classe entrent/.test(vue(P)), vue(P));
  T("Blitz 5+3 et 30 minutes choisis d'avance, « Maintenant » aussi", P.document.querySelector('#clTnCad [aria-pressed="true"]').textContent === "Blitz 5+3" && /30/.test(P.document.querySelector('#clTnDuree [aria-pressed="true"]').textContent) && net(P.document.querySelector('#clTnDebut [aria-pressed="true"]').textContent) === "Maintenant");
  clic(P, '#clTnDebut [data-v="plus"]'); await avancer(300);
  T("« À une heure choisie » : un jour et une heure, par quarts d'heure", P.document.querySelectorAll("#clTnJour option").length === 8 && P.document.querySelectorAll("#clTnHeure option").length === 96 && /Aujourd'hui/.test(vue(P)) && /Demain/.test(vue(P)), vue(P).slice(0, 300));
  clic(P, '#clTnDebut [data-v="now"]'); await avancer(300);
  clic(P, '#clTnCad [data-v="9"]'); clic(P, '#clTnDuree [data-v="20"]'); await avancer(200);
  T("les choix restent quand on change de debut", P.clTn.cad === 9 && P.clTn.duree === 20 && P.document.querySelector('#clTnCad [aria-pressed="true"]').textContent === "Blitz 3+2");
  clic(P, "#clTnLancer"); await avancer(1500);
  const ANN = un("SELECT * FROM tournois WHERE groupe_id = ?", G);
  const ID = ANN && ANN.id, AR = "arene-" + ID;
  T("lance : l'annonce est dans la base (3+2, 20 minutes, debut dans 3 minutes)", !!ANN && ANN.etat === 0 && ANN.cad === 9 && ANN.duree === 20 && Math.abs(ANN.debut - maintenant - 3 * 60e3) < 5000, JSON.stringify(ANN));
  T("le tableau le dit, avec « Suivre » et « Annuler »", /Tournoi lancé/.test(vue(P)) && existe(P, "[data-cl-tn-voir]") && net(P.document.querySelector("[data-cl-tn-fin]").textContent) === "Annuler" && /20 min \| Blitz 3\+2/.test(vue(P)) && /Commence dans/.test(vue(P)), vue(P).slice(-500));
  T("plus de « Nouveau tournoi » tant que celui-ci est annonce", !existe(P, '#menuClassesVue [data-cl="tnNouveau"]'));

  /* ---------- L'eleve le trouve ---------- */
  console.log("--- L'eleve le trouve ---");
  const E = await page("fr", { p: "Anna" });
  await avancer(5000); await arrivee(E); await fermerBravo(E);
  E.setMode("jouer"); await avancer(1500); await pause(600); await avancer(1500); await pause(300); await avancer(1000);
  const carteCl = w => w.document.getElementById("tnCarteClasse");
  T("la carte du tournoi de classe en tete de Jouer", !!carteCl(E) && !carteCl(E).classList.contains("hide") && /Tournoi de la classe/.test(net(carteCl(E).textContent)) && /La classe de Prof/.test(net(carteCl(E).textContent)) && /Blitz 3\+2/.test(net(carteCl(E).textContent)) && /J'entre →/.test(net(carteCl(E).textContent)), carteCl(E) && net(carteCl(E).textContent));
  T("la carte du tournoi du week-end, elle, reste cachee un mercredi", !carteVisible(E));
  T("aucune question au serveur des parties pour la carte du week-end", !appelsTournoi.some(x => x.startsWith("Anna@")), appelsTournoi.join(" "));
  T("le point du menu s'allume pour l'eleve", E.cp.tnPoint === 1 && E.cp.tnClasse === 1);
  await maClasse(E);
  T("« Ma classe » : la rubrique « Tournoi » et « J'entre dans le tournoi »", /Tournoi/.test(vue(E)) && existe(E, "[data-cl-tn-entrer]") && /J'entre dans le tournoi/.test(vue(E)) && /20 min \| Blitz 3\+2/.test(vue(E)), vue(E).slice(0, 400));
  clic(E, "[data-cl-tn-entrer]"); await avancer(2000);
  T("l'eleve entre : l'arene, a son nom de tournoi de classe", E.mode === "tournoi" && /Tournoi de la classe/.test(arene(E)) && /avant la première partie/.test(arene(E)) && /Blitz 3\+2/.test(arene(E)) && /Sortir du tournoi/.test(arene(E)), arene(E));
  T("il est inscrit dans l'arene", !!garde(AR, "j:" + J.Anna.id) && garde(AR, "ar").g === G);
  const F = await page("fr", { p: "Bob" });
  await avancer(5000); await arrivee(F); await fermerBravo(F);
  F.setMode("jouer"); await avancer(1500); await pause(600); await avancer(1500); await pause(300); await avancer(1000);
  clic(F, "#tnCarteClasse"); await avancer(2000);
  T("Bob entre par la carte de Jouer", F.mode === "tournoi" && !!garde(AR, "j:" + J.Bob.id), arene(F));

  /* ---------- L'enseignant suit ---------- */
  console.log("--- L'enseignant suit ---");
  await tableau(P);
  clic(P, "[data-cl-tn-voir]"); await avancer(2500);
  T("« Suivre » : l'arene de l'enseignant, sans l'inscrire", P.mode === "tournoi" && !garde(AR, "j:" + J.Prof.id) && /Tu suis le tournoi sans jouer/.test(arene(P)), arene(P));
  T("avant le debut, il voit qui est entre", /2 joueurs/.test(arene(P)) && [...P.document.querySelectorAll("#pane-tournoi .tn-entres span")].map(x => x.textContent).sort().join() === "Anna,Bob", arene(P));
  T("« Jouer aussi » et « Annuler le tournoi »", existe(P, '#pane-tournoi [data-tn="jouerAussi"]') && net(P.document.querySelector('#pane-tournoi [data-tn="finir"]').textContent) === "Annuler le tournoi");
  await jusqua(ANN.debut + 4000);
  const fa = garde(AR, "j:" + J.Anna.id), PARTIE = fa.g;
  T("au debut, Anna et Bob sont apparies ; chacun passe sur sa partie", !!PARTIE && E.mode === "friend" && F.mode === "friend" && E.directE && E.directE.ar === ID, JSON.stringify(fa));
  T("le bandeau du tournoi au-dessus de l'echiquier", !E.document.getElementById("tnBandeau").classList.contains("hide"));
  T("l'enseignant : reste, joueurs, parties en cours", /Restant/i.test(arene(P)) && /Joueurs/i.test(arene(P)) && /En cours/i.test(arene(P)) && existe(P, '#pane-tournoi [data-tn="grand"]') && net(P.document.querySelector('#pane-tournoi .btnrow [data-tn="finir"]').textContent) === "Terminer maintenant", arene(P));
  /* La partie se joue : les Blancs gagnent. */
  const fil = async (id, p) => (await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: J[p].cookie } }), env)).webSocket;
  const blancs = fa.gc === "b" ? "Anna" : "Bob", noirs = blancs === "Anna" ? "Bob" : "Anna";
  const WB = await fil(PARTIE, blancs), WN = await fil(PARTIE, noirs);
  let nc = 0;
  for (const c of "e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7".split(" ")) await faux.envoyer(PARTIE, nc++ % 2 ? WN : WB, { t: "coup", c });
  await avancer(6000);
  T("la partie finie, les deux eleves reviennent a l'arene", E.mode === "tournoi" && F.mode === "tournoi", E.mode + " " + F.mode);
  const lignes = w => [...w.document.querySelectorAll("#pane-tournoi .tn-liste li")].map(x => net(x.textContent));
  T("l'enseignant voit tout le classement, le gagnant devant", lignes(P).length === 2 && lignes(P)[0].startsWith("1" + blancs) && /2 pts/.test(lignes(P)[0]), lignes(P).join(" / "));
  clic(P, '#pane-tournoi [data-tn="grand"]'); await avancer(400);
  const grand = P.document.getElementById("cpjGrand");
  T("« Montrer en grand » : la grande fenetre, avec le classement", grand.classList.contains("ouvert") && grand.querySelectorAll(".tn-liste li").length === 2 && /Tournoi de la classe/.test(net(grand.querySelector("h2").textContent)), net(grand.textContent).slice(0, 200));
  clic(P, "#cpjGrand [data-cl-grand-fermer]"); await avancer(200);

  /* ---------- Terminer ---------- */
  console.log("--- Terminer ---");
  const finir = () => P.document.querySelector('#pane-tournoi .btnrow [data-tn="finir"]');
  finir().click(); await avancer(300);
  T("un premier appui demande confirmation", net(finir().textContent) === "Touche encore pour terminer" && garde(AR, "ar").phase === "jeu", net(finir().textContent));
  /* Les parties relancees entre-temps finissent d'abord : on laisse les pages tranquilles. */
  finir().click(); await avancer(1500);
  T("le second termine : plus aucune partie ne commence", ["prolongation", "fini"].includes(garde(AR, "ar").phase), JSON.stringify(garde(AR, "ar")));
  /* S'il reste une partie en cours, elle va a son terme (les Noirs abandonnent). */
  for (let i = 0; i < 4 && garde(AR, "ar").phase !== "fini"; i++) {
    const g2 = (garde(AR, "j:" + J.Anna.id) || {}).g;
    if (g2) { const w2 = await fil(g2, "Anna"), w3 = await fil(g2, "Bob"); await faux.envoyer(g2, garde(AR, "j:" + J.Anna.id).gc === "b" ? w2 : w3, { t: "coup", c: "e2e4" }); await faux.envoyer(g2, garde(AR, "j:" + J.Anna.id).gc === "b" ? w3 : w2, { t: "coup", c: "e7e5" }); await faux.envoyer(g2, w2, { t: "abandon" }); }
    await avancer(8000);
  }
  T("le classement est arrete et garde", garde(AR, "ar").phase === "fini" && garde(AR, "ar").ecrit === 1, JSON.stringify(garde(AR, "ar")));
  const FINI = un("SELECT * FROM tournois WHERE id = ?", ID);
  T("la base : le tournoi est fini, pour la classe, avec 2 joueurs", FINI.etat === 2 && FINI.groupe_id === G && FINI.joueurs === 2 && FINI.duree < 20, JSON.stringify(FINI));
  await avancer(4000);
  const fin = w => net((w.document.getElementById("duelContenu") || { textContent: "" }).textContent);
  T("l'eleve : la fenetre de fin du tournoi de classe, podium et Elo Blitz", /Tournoi de la classe terminé/i.test(fin(E)) && /sur 2/.test(fin(E)) && E.document.querySelectorAll("#duelContenu .tn-marche").length === 3 && /Elo Blitz/.test(fin(E)), fin(E));
  T("l'enseignant : « Le tournoi est terminé », le podium, tout le classement", /Le tournoi est terminé/.test(arene(P)) && P.document.querySelectorAll("#pane-tournoi .tn-marche").length === 3 && lignes(P).length === 2 && existe(P, '#pane-tournoi [data-tn="classe"]'), arene(P));
  T("le badge « Premier tournoi » est note pour l'eleve", !!E.bxEtat().f.tn_1);
  clic(P, '#pane-tournoi [data-tn="classe"]'); await avancer(2500);
  T("« Retour » ramene l'enseignant au tableau de sa classe, qui range le tournoi dans les passes", /Tournoi du 2 décembre/.test(vue(P)) && existe(P, '#menuClassesVue [data-cl="tnNouveau"]'), vue(P).slice(-500));

  /* ---------- Apres ---------- */
  console.log("--- Apres : le classement, pour la classe seulement ---");
  E.duelFermer(); await avancer(500);
  await maClasse(E);
  T("« Ma classe » : « Tournois passés », avec le rang de l'eleve", /Tournois passés/.test(vue(E)) && /Tournoi du 2 décembre/.test(vue(E)) && /sur 2/.test(vue(E)), vue(E).slice(-400));
  clic(E, '#menuClassesVue [data-cl="tnClassement"]'); await avancer(1500);
  T("son classement : les deux eleves, fiches privees comprises", E.document.querySelectorAll("#menuClassesVue .tn-liste li").length === 2 && /Anna/.test(vue(E)) && /Bob/.test(vue(E)) && /Blitz 3\+2/.test(vue(E)), vue(E));
  r = await api("tournoi", "GET", "classement?id=" + ID, null, "Hors");
  T("un membre hors de la classe : ce tournoi n'existe pas", r.s === 404, JSON.stringify(r));
  r = await api("tournoi", "GET", "classement?id=" + ID, null, "Prof");
  T("l'enseignant le lit, sans y avoir joue", r.s === 200 && r.j.liste.length === 2 && r.j.moi === null && r.j.g === 1, JSON.stringify(r));
  r = await api("tournoi", "GET", "classement?id=" + ID, null, "Cleo");
  T("une eleve qui n'a pas joue aussi", r.s === 200 && r.j.liste.length === 2, JSON.stringify(r));
  r = await api("tournoi", "GET", "liste", null, "Anna");
  T("« Mes tournois » compte le tournoi de classe (g: 1)", r.s === 200 && r.j.miens.length === 1 && r.j.miens[0].g === 1 && r.j.compteurs.n === 1, JSON.stringify(r.j));
  r = await api("tournoi", "GET", "liste", null, "Hors");
  T("la liste des tournois publics recents ne le montre pas", r.s === 200 && r.j.recents.length === 0, JSON.stringify(r.j.recents));
  r = await api("groupe", "GET", "liste", null, "Anna");
  T("la liste des classes n'annonce plus de tournoi", r.j.rejoints[0].tournoi === null && typeof r.j.h === "number", JSON.stringify(r.j.rejoints[0]));
  r = await api("compte", "GET", "exporter", null, "Anna");
  T("« Exporter mes donnees » dit « classe »", !!r.j && Array.isArray(r.j.tournois) && r.j.tournois.length === 1 && r.j.tournois[0].sorte === "classe", JSON.stringify(r.j && r.j.tournois));

  console.log("--- Quitter, supprimer ---");
  r = await api("groupe", "POST", "quitter", { g: G }, "Bob");
  T("Bob quitte la classe : son resultat part, celui d'Anna reste", r.s === 200 && !un("SELECT 1 AS x FROM tournois_joueurs WHERE tournoi_id = ? AND compte_id = ?", ID, J.Bob.id) && !!un("SELECT 1 AS x FROM tournois_joueurs WHERE tournoi_id = ? AND compte_id = ?", ID, J.Anna.id));
  r = await api("groupe", "POST", "retirer", { g: G, pseudo: "Anna" }, "Prof");
  T("Anna est retiree : son resultat part aussi, ses badges restent", !un("SELECT 1 AS x FROM tournois_joueurs WHERE tournoi_id = ?", ID) && un("SELECT valeur FROM stats WHERE compte_id = ? AND cle = 'tournoi.n'", J.Anna.id).valeur === 1);
  r = await api("groupe", "POST", "supprimer", { g: G }, "Prof");
  T("la classe supprimee : ses tournois partent avec elle", r.s === 200 && !un("SELECT 1 AS x FROM tournois WHERE groupe_id = ?", G));

  /* ---------- Dix langues ---------- */
  console.log("--- Dix langues ---");
  const DICTS = {}; for (const l of CODES) if (l !== "en") DICTS[l] = require("../langues/" + l + "/app.js");
  const cles = new Set();
  for (const f of ["tournoi_ecrans.js", "classes_ecrans.js", "mes_tournois.js"]) {
    const tout = lire(f);
    for (const m of tout.matchAll(/\b(?:t|tnE|clE|clT|mtE)\(\s*"((?:[^"\\]|\\.)*)"/g)) cles.add(m[1]);
    for (const m of tout.matchAll(/\? "([^"]+)" : "([^"]+)"/g)) { if (/^[A-Z{]/.test(m[1]) && /[a-z]{3}/.test(m[1])) { cles.add(m[1]); cles.add(m[2]); } }
    for (const m of tout.matchAll(/\[\["?\w+"?, "([^"]+)"/g)) cles.add(m[1]);
    for (const m of tout.matchAll(/\], \["\w+", "([^"]+)"/g)) cles.add(m[1]);
    for (const m of tout.matchAll(/CL_TN_ERREURS = \{([\s\S]*?)\};/g)) for (const x of m[1].matchAll(/: "([^"]+)"/g)) cles.add(x[1]);
    for (const m of tout.matchAll(/clInfobulle\("\w+", "([^"]+)"/g)) cles.add(m[1]);
  }
  for (const k of ["Play too", "End now", "Cancel the tournament", "Show it large", "Players", "Follow", "Follow →", "Tournament ended.", "Tournament cancelled.", "Past tournaments", "Rapid Elo", "Club tournament finished", "Tap again to end", "Tap again to cancel", "At a chosen time", "Start time", "Duration"]) cles.add(k);
  const manquent = [];
  for (const l in DICTS) for (const k of cles) if (!(k in DICTS[l])) manquent.push(l + " : " + k);
  T("chaque phrase des ecrans est traduite dans les 9 autres langues (" + cles.size + " phrases)", cles.size > 150 && manquent.length === 0, manquent.slice(0, 10).join(" | "));
  const DEB = /^[\s\u00a0\u202f]*[:;!?]/;
  T("jamais « : ; ! ? » seul au debut d'une phrase traduite, jamais « · »", ![...cles].some(k => Object.values(DICTS).some(d => typeof d[k] === "string" && (DEB.test(d[k]) || d[k].includes("·")))));
  const priv = { en: require("../legal_en.json").privacy };
  for (const l in DICTS) priv[l] = DICTS[l]["@privacy"];
  const MOT = { en: "class or club tournament", fr: "tournoi de classe ou de club", es: "torneo de clase o de club", pt: "torneio de turma ou de clube", de: "Klassen- oder Vereinsturnier", ru: "Турнир класса или клуба", it: "torneo di classe o di circolo", tr: "Sınıf veya kulüp turnuvası", pl: "Turniej klasy lub klubu", id: "Turnamen kelas atau klub" };
  /* 39 paragraphes : les 37 du site depuis les parties gardees 30 jours (2026-12-03), plus celui du tournoi de classe, plus celui du rappel de l'exercice du jour (2026-12-06). */
  T("la page Confidentialite parle du tournoi de classe dans les dix langues", CODES.every(l => priv[l].includes(MOT[l]) && priv[l].split("<p>").length === 39), CODES.filter(l => !priv[l].includes(MOT[l])).join());
  /* En tete des nouveautes de son jour : une nouveaute plus recente peut
     passer devant (l'entraineur d'ouvertures, 06/12). */
  const TOUTES = require("../nouveautes.json"), RANG = TOUTES.findIndex(e => e.attend === "tournois" && e.en[0] === "Class tournaments");
  const NV = TOUTES[RANG] || {};
  T("la nouveaute est en tete (seules des plus recentes devant)", RANG >= 0 && TOUTES.slice(0, RANG).every(e => e.d > NV.d), RANG);
  T("la nouveaute est en tete, dans les dix langues, et attend l'ouverture des tournois", NV.attend === "tournois" && CODES.every(l => Array.isArray(NV[l]) && NV[l].length === 2 && NV[l][1].length > 100 && !NV[l][1].includes("·")), JSON.stringify(NV).slice(0, 200));
  const BT = { en: require("../badges-textes/en.json") }; for (const l in DICTS) if (l !== "fr") BT[l] = require("../badges-textes/" + l + ".json");
  const WE = { en: "weekend", es: "fin de semana", pt: "fim de semana", de: "Wochenend", ru: "выходного", it: "fine settimana", tr: "hafta sonu", pl: "weekendow", id: "akhir pekan" };
  T("« Premier tournoi » et « 10 tournois » ne disent plus « du week-end » (un tournoi de classe compte)", Object.keys(BT).every(l => !BT[l].tn_1[1].toLowerCase().includes(WE[l].toLowerCase()) && !BT[l].tn_10[1].toLowerCase().includes(WE[l].toLowerCase())) && /\["tn_1","tournois","Jouer un tournoi",/.test(lire("badges-catalogue.js")));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
