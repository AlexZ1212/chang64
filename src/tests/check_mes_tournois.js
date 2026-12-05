/* Verification automatique de chang64.
   Lancement : node tests/check_mes_tournois.js
   Le site doit avoir ete construit au prealable : node build_site.js

   « Mes tournois » dans le menu (2026-12-01, phase 4 ; maquette
   design/mes-tournois/). La page francaise (jsdom) recoit des reponses
   inventees de /api/partie/tournoi et /api/tournoi/... : rien ne part vers un
   serveur.

   Ce que ce test garde :
   - la ligne du menu : cachee pour un visiteur, cachee tant que les tournois
     ne sont pas ouverts (interrupteur TOURNOIS eteint), montree ensuite ;
   - en semaine, ouvrir le menu ne demande rien au serveur des parties ; le
     samedi, une seule fois, et une reponse { actif: 0 } laisse la ligne cachee ;
   - la vue : le prochain tournoi, les compteurs, les tournois passes (les
     lignes de « Tes parties »), le classement d'un tournoi, le retour ;
   - fiche privee et eleve d'une classe : la phrase a la place du bouton ;
   - une panne du serveur : un message, pas d'ecran vide ;
   - les textes dans les dix langues, l'aiguillage, le lot, la nouveaute des
     tournois toujours en attente. */
const fs = require("fs"), path = require("path");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { ouvrir } = require("./outils/page_langue.js");
const { CODES } = require("../langues/registre.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const SRC = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(SRC, f), "utf8");
const pause = ms => new Promise(r => setTimeout(r, ms));
const net = s => String(s || "").replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

/* ---------- Ce qui se lit dans les sources ---------- */
const tpl = lire("template.html"), aig = lire("aiguillage.js"), lb = lire("lots_build.js"), mt = lire("mes_tournois.js"), tn = lire("tournoi.js");
T("la ligne « Mes tournois » est sous « Mes classes », cachee par defaut", /id="menuClassesLigne"[^\n]*\n(?:[^\n]*-->\n|[^\n]*\n)*?[^\n]*id="menuTournoisLigne" hidden/.test(tpl.replace(/\r/g, "")));
T("...et sa vue dans le tiroir", /<div class="tiroir-vue" id="menuTournoisVue" hidden><\/div>/.test(tpl));
T("aiguillage : « tournoi » a son rang dans menu:vue et menu:ouvrir", /"menu:vue": \[[^\]]*"tournoi"/.test(aig) && /"menu:ouvrir": \[[^\]]*"tournoi"/.test(aig));
T("le lot « tournoi » porte mes_tournois.js", /\["tournoi", \["tournoi_ecrans\.js", "mes_tournois\.js"\]\]/.test(lb));
T("aucune nouvelle table ni nouvelle route : la vue lit /api/tournoi/liste et classement", /\/api\/tournoi\//.test(mt) && !/method:\s*"(POST|PUT|DELETE)"/.test(mt));
const nv = require("../nouveautes.json");
T("Nouveautes : pas d'entree a part, celle des tournois attend toujours l'interrupteur", nv.some(n => n.attend === "tournois" && n.en[0] === "Weekend tournaments") && !nv.some(n => /Mes tournois|My tournaments/.test(JSON.stringify(n))));

/* Chaque phrase de la vue, traduite dans les neuf autres langues. */
const cles = new Set();
for (const src of [mt, tn.slice(tn.indexOf("« Mes tournois » dans le menu"))])
  for (const m of src.matchAll(/(?:\bt|mtE|tnE)\("((?:[^"\\]|\\.)+)"/g)) cles.add(JSON.parse('"' + m[1] + '"'));
for (const m of mt.matchAll(/\["([A-Z][a-z ]+)", tnNb/g)) cles.add(m[1]);
for (const m of mt.matchAll(/(?:bouton = [^;]*?)"([A-Z][^"]+)"/g)) cles.add(m[1]);
for (const k of ["See the tournament", "Back to the tournament", "Join the tournament", "Next tournament", "In progress", "Your tournaments", "Ranking"]) cles.add(k);
cles.add("My tournaments");
const manque = [];
for (const l of CODES.filter(x => x !== "en")) {
  const d = require("../langues/" + l + "/app.js");
  for (const k of cles) if (!d[k] || !(typeof d[k] === "string" || typeof d[k] === "object")) manque.push(l + ":" + k);
}
T("les " + cles.size + " phrases de la vue, dans les 9 autres langues", manque.length === 0, manque.slice(0, 8).join(" | "));

/* ---------- La page ---------- */
const J = 864e5;
const SAMEDI = Date.UTC(2026, 11, 5, 16, 0, 0);          /* samedi 5 decembre, 17 h a Paris */
const MARDI = Date.UTC(2026, 11, 1, 9, 0, 0);            /* mardi 1er decembre, 10 h a Paris */
const idDe = ms => new Date(ms).toISOString().slice(0, 10) + "-17";
const prochain = deb => ({ id: idDe(deb), debut: deb, fin: deb + 30 * 60000, inscription: deb - 10 * 60000, cad: 1 });
const passe = (jours, rang, joueurs, v, n, d) => { const deb = SAMEDI - jours * J; return { id: idDe(deb), debut: deb, cad: 1, joueurs, rang, points: 2 * v + n, v, n, d }; };
const MIENS = [passe(6, 2, 23, 4, 1, 1), passe(7, 5, 31, 3, 1, 2), passe(13, 1, 14, 5, 0, 0)];
let maintenant = MARDI, cas = {}, appels = [];

(async () => {
  const w = await ouvrir("fr", {
    attente: 1500,
    avant(win) {
      const Vraie = win.Date;
      class FausseDate extends Vraie { constructor(...a) { if (a.length) super(...a); else super(maintenant); } static now() { return maintenant; } }
      win.Date = FausseDate;
      win.fetch = async u => {
        const s = String(u);
        appels.push(s.replace(/^https?:\/\/[^/]+/, ""));
        const rep = (j, st) => ({ status: st || 200, ok: (st || 200) < 300, json: async () => j });
        if (s.includes("/api/partie/tournoi")) return cas.actif === 0 ? rep({ actif: 0, h: maintenant }) : rep(Object.assign({ actif: 1, h: maintenant, max: 300, prochain: prochain(SAMEDI), ferme: null, arene: null }, cas.partie || {}));
        if (s.includes("/api/tournoi/liste")) return cas.liste503 ? rep({ erreur: "indisponible" }, 503) : rep({ h: maintenant, prochain: prochain(SAMEDI), recents: [], miens: cas.miens || [], compteurs: cas.compteurs || { n: 0, podium: 0, v: 0 }, seuils: { vainqueur: 4, podium: 6, max: 300 } });
        if (s.includes("/api/tournoi/classement")) {
          const liste = Array.from({ length: 12 }, (_, i) => ({ rang: i + 1, p: i === 1 ? "Anna" : "Joueur_" + (i + 1), points: 12 - i, v: 3, n: 1, d: 1 }));
          liste[1].moi = 1;
          return rep({ id: MIENS[0].id, debut: MIENS[0].debut, cad: 1, joueurs: 12, liste, moi: liste[1] });
        }
        return new Promise(() => {});
      };
    }
  });
  const $ = id => w.document.getElementById(id);
  const vue = () => $("menuTournoisVue");
  const ligne = () => $("menuTournoisLigne");
  const ouvrirMenu = async () => { w.menuFermer(); await pause(50); w.menuOuvrir(); await pause(80); };
  w.checkBadges = () => {}; w.bxVerifier = () => {};

  /* Visiteur. */
  await ouvrirMenu();
  T("visiteur : la ligne reste cachee", ligne().hidden === true);

  /* Membre, tournois jamais vus ouverts. */
  w.eval('cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 }');
  w.bxEtat().c.tournois = 0;
  appels = [];
  await ouvrirMenu();
  T("membre, tournois pas encore ouverts : la ligne reste cachee", ligne().hidden === true);
  T("...et en semaine, le serveur des parties n'est pas interroge", !appels.some(a => a.includes("/api/partie/tournoi")), appels.join());

  /* Samedi, interrupteur eteint. */
  maintenant = SAMEDI - 3 * 3600e3; cas = { actif: 0 };
  appels = [];
  await ouvrirMenu(); await pause(300);
  T("samedi, interrupteur eteint : une seule question au serveur...", appels.filter(a => a.includes("/api/partie/tournoi")).length === 1, appels.join());
  T("...et la ligne reste cachee", ligne().hidden === true && !w.bxEtat().c.tournois);

  /* Samedi, interrupteur allume. */
  cas = {}; w.eval("TN.lu = 0");
  await ouvrirMenu(); await pause(300);
  T("samedi, interrupteur allume : la ligne apparait", ligne().hidden === false);

  /* Un membre sans tournoi, en semaine. */
  maintenant = MARDI; w.eval("TN.lu = 0"); cas = {};
  ligne().click(); await pause(400);
  let txt = net(vue().textContent);
  T("la vue s'ouvre, titre « Mes tournois »", !vue().hidden && net($("menuTitre").textContent) === "Mes tournois" && $("menuAccueil").hidden);
  T("sans tournoi : le prochain (samedi 5 decembre, 17:00) et la phrase d'accueil", /Prochain tournoi/i.test(txt) && /samedi 5 décembre/.test(txt) && /Tu n'as pas encore joué de tournoi/.test(txt) && /17:00|17 h/.test(txt), txt.slice(0, 300));
  T("...en semaine, pas de bouton vers l'arene", !vue().querySelector("[data-mt-ouvrir]"));
  T("...le separateur « | », jamais de point median (choix d'Alexandre, 01/12)", /17:00 \| 30 min \| Blitz 5\+3/.test(txt) && !/·/.test(vue().textContent), txt.slice(0, 200));
  T("...ni compteurs ni lignes", !vue().querySelector(".mt-tuiles") && !vue().querySelector(".history-item"));

  /* Plusieurs tournois. */
  cas = { miens: MIENS, compteurs: { n: 3, podium: 2, v: 1 } }; w.eval("TN.lu = 0");
  await w.mtVue("liste"); txt = net(vue().textContent);
  const items = vue().querySelectorAll(".history-item");
  T("plusieurs tournois : une ligne par tournoi, du plus recent au plus ancien", items.length === 3 && /dimanche/.test(net(items[0].textContent)) && /samedi/.test(net(items[1].textContent)));
  T("...la pastille du rang, verte sur le podium", items[0].querySelector(".res").textContent === "2" && items[0].querySelector(".res.win") && items[1].querySelector(".res.draw"));
  T("...le rang sur le nombre de joueurs et les points (separes par « | »), le bilan avec des virgules", / \| 2e sur 23 \| 9 pts/.test(net(items[0].textContent)) &&/4 victoires, 1 nulle, 1 défaite/.test(net(items[0].textContent)), net(items[0].textContent));
  T("...les trois compteurs", net(vue().querySelector(".mt-tuiles").textContent).replace(/\s/g, "") === "3Tournois2Podiums11resplaces");
  T("...sous les compteurs, les seuils dits en clair (essai du 5/12)", /Les podiums comptent à partir de 6 joueurs, les 1res places à partir de 4\./.test(net(vue().querySelector(".mt-tuiles").nextElementSibling.textContent)), vue().querySelector(".mt-tuiles").nextElementSibling && net(vue().querySelector(".mt-tuiles").nextElementSibling.textContent));
  { const r = lire("functions/api/tournoi/regles.js"), m = lire("mes_tournois.js");
    T("...et ces seuils sont ceux du serveur (PODIUM_MIN 6, VAINQUEUR_MIN 4)", /PODIUM_MIN = 6;/.test(r) && /VAINQUEUR_MIN = 4;/.test(r) && /\{ p: 6, v: 4 \}/.test(m)); }
  T("...et la duree de conservation", /Tes résultats sont gardés un an/.test(txt));

  /* Le classement d'un tournoi. */
  items[0].click(); await pause(300);
  const lis = vue().querySelectorAll(".tn-liste li");
  T("le classement : ses lignes, la mienne en avant", lis.length === 12 && lis[1].classList.contains("cpj-moi") && /Anna/.test(net(lis[1].textContent)));
  T("...le nombre de parties ecrit en entier (« 5 parties », pas « 5 p. »)", /5 parties/.test(net(lis[0].textContent)) && !/\d p\./.test(net(vue().textContent)), net(lis[0].textContent));
  T("...mon rang en tete et le titre du tournoi", /2e sur 12/.test(net(vue().textContent)) && /Tournoi du dimanche/.test(net($("menuTitre").textContent)), net(vue().textContent).slice(0, 120) + " / " + $("menuTitre").textContent);
  T("...pas de « 50 premiers » quand tout le monde est la", !/50 premiers/.test(net(vue().textContent)));
  vue().querySelector('[data-mt="liste"]').click(); await pause(300);
  T("« Retour » ramene a la liste", vue().querySelectorAll(".history-item").length === 3);

  /* Le jour meme, puis pendant le tournoi. */
  maintenant = SAMEDI - 2 * 3600e3; w.eval("TN.lu = 0");
  await w.mtVue("liste");
  let b = vue().querySelector("[data-mt-ouvrir]");
  T("samedi avant 17 h : « Commence dans 2 h 0 min » et « Voir le tournoi »", /Commence dans 2 h 0 min/.test(net(vue().textContent)) && b && /Voir le tournoi/.test(net(b.textContent)), net(vue().textContent).slice(0, 200));
  maintenant = SAMEDI + 12 * 60000; w.eval("TN.lu = 0");
  cas.partie = { arene: { id: idDe(SAMEDI), phase: "jeu", nb: 23, jeu: 9, inscrit: 1, parties: 3, arrete: 0 } };
  await w.mtVue("liste");
  b = vue().querySelector("[data-mt-ouvrir]");
  T("pendant le tournoi, inscrit : « En cours » et « Retour au tournoi »", /En cours/.test(net(vue().textContent)) && /23 joueurs/.test(net(vue().textContent)) && b && /Retour au tournoi/.test(net(b.textContent)), net(vue().textContent).slice(0, 200));
  let vers = "";
  const vraiSetMode = w.setMode; w.setMode = m => { vers = m; };
  b.click(); await pause(700);
  w.setMode = vraiSetMode;
  T("...le bouton ferme le menu et ouvre l'arene, comme la carte de Jouer", vers === "tournoi" && w.eval("TN.vue") === idDe(SAMEDI) && $("menuTiroir").hidden, [vers, w.eval("TN.vue"), $("menuTiroir").hidden].join());

  /* Fiche privee, eleve d'une classe. */
  await ouvrirMenu(); w.menuVue("tournois"); await pause(300);
  cas = { miens: MIENS.slice(0, 1), compteurs: { n: 1, podium: 1, v: 0 }, partie: { ferme: "prive" } }; w.eval("TN.lu = 0"); maintenant = MARDI;
  await w.mtVue("liste"); txt = net(vue().textContent);
  T("fiche privee : la phrase de la carte de Jouer, sans bouton, l'historique reste", /Ta fiche privée les ferme/.test(txt) && !vue().querySelector("[data-mt-ouvrir]") && vue().querySelectorAll(".history-item").length === 1);
  cas = { partie: { ferme: "classe" } }; w.eval("TN.lu = 0");
  await w.mtVue("liste"); txt = net(vue().textContent);
  T("eleve d'une classe sans historique : la phrase, rien d'autre", /Fermé tant que tu es dans une classe/.test(txt) && !/Tes tournois/i.test(txt) && !vue().querySelector("[data-mt-ouvrir]"));

  /* Panne. */
  cas = { liste503: 1 }; w.eval("TN.lu = 0");
  await w.mtVue("liste");
  T("serveur sans tables : un message, pas un ecran vide", /pas disponibles pour le moment/.test(net(vue().textContent)), net(vue().textContent).slice(0, 200));

  /* Deconnexion : la ligne disparait. */
  w.eval("cp = null");
  await ouvrirMenu();
  T("membre deconnecte : la ligne se cache", ligne().hidden === true);

  try { w.close(); } catch (e) {}
  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
