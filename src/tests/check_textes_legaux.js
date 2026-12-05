/* Mentions legales et Confidentialite hors de la page (2026-12-02).
   Lancement : node tests/check_textes_legaux.js (apres node build_site.js)

   Les textes vivent dans data/legaux-<langue>.json. Verifie : aucun texte
   perdu dans les dix langues, rien ne reste dans la page, le chargement a
   l'ouverture, la panne de reseau puis son retour, et la lecture d'avance qui
   les garde pour le hors-ligne. */
const fs = require("fs"), path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { lire, SITE } = require("./outils/page_langue.js");
const SRC = path.join(__dirname, "..");
const { CODES } = require("../langues/registre.js");
const LEGAL = JSON.parse(fs.readFileSync(path.join(SRC, "legal_en.json"), "utf8"));
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const attendre = ms => new Promise(r => setTimeout(r, ms));
const chemin = l => path.join(SITE, l === "en" ? "" : l, "index.html");
const brute = l => fs.readFileSync(chemin(l), "utf8");
const bloc = h => JSON.parse(h.match(/<script type="application\/json" id="langue">([\s\S]*?)<\/script>/)[1]);
const fichier = l => JSON.parse(fs.readFileSync(path.join(SITE, "data", "legaux-" + l + ".json"), "utf8"));

/* Une page sans les textes. etat.mode : "attente", "ok" ou "panne". */
function ouvrir(l, etat, o) {
  o = o || {};
  etat.legaux = [];
  const w = new JSDOM(lire(chemin(l), { sansLegaux: true }), {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/" + (l === "en" ? "" : l + "/"),
    virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      if (o.economie) Object.defineProperty(w.navigator, "connection", { value: { saveData: true }, configurable: true });
      /* La lecture d'avance attend 8 s : ramenees a 300 ms. */
      const st = w.setTimeout.bind(w);
      w.setTimeout = (f, ms, ...r) => st(f, ms === 8000 ? (o.avance ? 300 : 1e8) : ms, ...r);
      w.fetch = u => {
        if (!String(u).includes("/data/legaux-")) return new Promise(() => {});
        etat.legaux.push(String(u));
        if (etat.mode === "attente") return new Promise(() => {});
        if (etat.mode === "panne") return Promise.reject(new Error("hors ligne"));
        if (etat.mode === "404") return Promise.resolve({ ok: false, status: 404 });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(fichier(l)) });
      };
    }
  }).window;
  return attendre(1500).then(() => w);
}
const txt = (w, id) => w.document.getElementById(id).textContent.replace(/\s+/g, " ");

(async () => {
  console.log("--- Les textes, dans les dix langues ---");
  for (const l of CODES) {
    const dict = l === "en" ? null : require("../langues/" + l + "/app.js");
    const f = fichier(l), h = brute(l), b = bloc(h);
    const legal = dict ? dict["@legal"] : LEGAL.legal, priv = dict ? dict["@privacy"] : LEGAL.privacy;
    T(l + " : le fichier porte exactement les deux textes de la source", f.legal === legal && f.privacy === priv && legal.length > 1500 && priv.length > 8000);
    T(l + " : ils ne sont plus dans la page", !h.includes(JSON.stringify(priv).slice(1, 80).replace(/</g, "\\u003c")) && b.dict["@privacy"] === undefined && b.dict["@legal"] === undefined && b.legal === undefined && b.privacy === undefined);
    T(l + " : l'adresse est celle du fichier, avec l'empreinte de son contenu", b.legaux === "/data/legaux-" + l + ".json?v=" + require("../programme_build.js").empreinte(fs.readFileSync(path.join(SITE, "data", "legaux-" + l + ".json"), "utf8")), b.legaux);
  }

  console.log("--- A l'ouverture ---");
  let e = { mode: "ok" }, w = await ouvrir("fr", e);
  T("rien n'est demande tant que l'ecran n'est pas ouvert", e.legaux.length === 0, e.legaux.join());
  w.document.getElementById("footPrivacy").click();
  await attendre(400);
  T("Confidentialite s'affiche en francais, sans variable oubliee", txt(w, "privacyBody").length > 8000 && /adresse IP/.test(txt(w, "privacyBody")) && !/\{email\}|\{name\}/.test(txt(w, "privacyBody")), txt(w, "privacyBody").slice(0, 60));
  T("Mentions legales aussi, editeur rempli", /AlexZ1212/.test(txt(w, "legalBody")) && /Cloudflare, Inc\./.test(txt(w, "legalBody")));
  T("le titre demande garde le focus", w.document.activeElement && w.document.activeElement.id === "privacyTitle", w.document.activeElement && w.document.activeElement.id);
  w.eval("setMode('home')"); w.eval("setMode('legal')"); await attendre(200);
  T("rouvert : aucun second telechargement", e.legaux.length === 1 && txt(w, "privacyBody").length > 8000, e.legaux.length);
  w.close();

  console.log("--- Reseau lent, en panne, puis de retour ---");
  e = { mode: "attente" }; w = await ouvrir("fr", e);
  w.eval("setMode('legal')"); await attendre(200);
  T("en attendant : « Chargement… » dans les deux blocs", txt(w, "legalBody") === "Chargement…" && txt(w, "privacyBody") === "Chargement…", txt(w, "legalBody"));
  w.eval("setMode('home')"); w.eval("setMode('legal')"); await attendre(100);
  T("une seule demande a la fois", e.legaux.length === 1, e.legaux.length);
  w.close();
  for (const panne of ["panne", "404"]) {
    e = { mode: panne }; w = await ouvrir("fr", e);
    w.eval("setMode('legal')"); await attendre(250);
    T(panne + " : le message dit quoi faire", /Pas de connexion/.test(txt(w, "legalBody")) && /Pas de connexion/.test(txt(w, "privacyBody")), txt(w, "legalBody"));
    e.mode = "ok";
    w.dispatchEvent(new w.Event("online")); await attendre(300);
    T(panne + " : le texte arrive des que le reseau revient", txt(w, "privacyBody").length > 8000, txt(w, "privacyBody").slice(0, 40));
    w.close();
  }
  e = { mode: "panne" }; w = await ouvrir("fr", e);
  w.eval("setMode('legal')"); await attendre(250); e.mode = "ok";
  w.eval("setMode('home')"); w.eval("setMode('legal')"); await attendre(300);
  T("panne : rouvrir l'ecran suffit aussi", txt(w, "privacyBody").length > 8000);
  w.close();

  console.log("--- D'avance, pour le hors-ligne ---");
  e = { mode: "ok" }; w = await ouvrir("de", e, { avance: true }); await attendre(900);
  T("la page au repos va chercher le texte une fois, dans sa langue", e.legaux.length === 1 && /\/data\/legaux-de\.json\?v=[0-9a-f]{10}$/.test(e.legaux[0]), e.legaux.join());
  e.mode = "panne"; w.eval("setMode('legal')"); await attendre(150);
  T("hors ligne ensuite : il s'affiche", txt(w, "privacyBody").length > 8000 && e.legaux.length === 1, txt(w, "privacyBody").slice(0, 40));
  w.close();
  e = { mode: "ok" }; w = await ouvrir("de", e, { avance: true, economie: true }); await attendre(900);
  T("economie de donnees : rien d'avance", e.legaux.length === 0, e.legaux.join());
  w.close();
  const sw = fs.readFileSync(path.join(SITE, "sw.js"), "utf8");
  /* Depuis le 2026-12-05, les textes (legaux compris) ont leur cache a part,
     au nom fixe, que les publications n'effacent pas. */
  T("le service worker garde /data/ pour le hors-ligne", /url\.pathname\.startsWith\("\/data\/"\)/.test(sw) && /ranger\(c,r,resp\.clone\(\),BANQUE_PLAFOND\)/.test(sw));
  T("les textes legaux vont dans le cache des textes", /\(chemin\|[a-z|]*legaux[a-z|]*\)\[-\.\]/.test(sw) && /caches\.open\(TEXTES_CACHE\)\.then\(c=>ranger\(c,r,copy,TEXTES_PLAFOND\)\)/.test(sw));

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + (e && e.stack || e)); console.log("\n" + ok + " OK, " + (ko + 1) + " FAIL"); process.exit(1); });
