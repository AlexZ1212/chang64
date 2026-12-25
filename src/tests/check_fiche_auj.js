/* Verification automatique de chang64.
   Lancement : node tests/check_fiche_auj.js

   Fiche publique : champ « auj » pour le widget iPhone d'Alexandre
   (2026-12-25). GET /api/compte/profil?p=<pseudo> renvoie, en plus des champs
   habituels, sa journee : ld (dernier exercice du jour reussi), obj (objectif
   du jour), defis (defis de la semaine, avec leur liste l).
   - progression complete : tout est rendu, assaini ;
   - sans defis : defis = null, le reste est la ;
   - sans bx : objectif par defaut (3), defis = null ;
   - valeurs piegees : dates refusees, nombres bornes, types et motifs filtres ;
   - les champs d'avant ne changent pas, une fiche privee reste fermee (403) ;
   - cote page : defiEtat() garde la liste des trois defis, et la fusion de la
     synchronisation ne la perd pas. */
const path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});
const { fausseD1 } = require("../serveur_local.js");
const { ouvrir } = require("./outils/page_langue.js");

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + d : "")); } };
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
  const env = { DB: fausseD1() };
  async function appel(methode, route, corps, cookie) {
    const h = { Origin: "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = "application/json";
    if (cookie) h.Cookie = cookie;
    const r0 = route.split("?")[0];
    const req = new Request("https://chang64.com/api/compte/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const rep = await mod.onRequest({ request: req, env, params: { route: r0.split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    return { s: rep.status, j, cookie: (rep.headers.get("Set-Cookie") || "").split(";")[0] };
  }
  const creer = async (p, progress) => (await appel("POST", "creer", { pseudo: p, code: code(1), donnees: { progress } })).cookie;
  const poser = (p, progress) => env.DB.brut.prepare("UPDATE comptes SET donnees = ? WHERE pseudo = ?").run(JSON.stringify({ progress }), p);
  const fiche = async (p, cookie) => appel("GET", "profil?p=" + p, undefined, cookie);

  const LISTE = [{ type: "resoudre", cible: 20 }, { type: "motif", cible: 5, theme: "Knight fork" }, { type: "coord", cible: 15 }];
  const complet = {
    solved: 12, rating: 900, days: 4, lastDay: "2026-12-24", badges: ["solved_1"],
    bx: { c: { objectif: 3, jour: "2026-12-25", jourN: 2, defis: { lundi: "2026-12-21", p: [12, 1, 0], ok: [false, false, false], jours: [], objJours: [], l: LISTE } } }
  };

  console.log("--- Progression complete ---");
  await creer("Lea", complet);
  let r = await fiche("Lea");
  T("la fiche s'ouvre", r.s === 200, r.s);
  const a = r.j && r.j.auj;
  T("auj est la", !!a && typeof a === "object");
  T("ld = dernier exercice du jour reussi", a && a.ld === "2026-12-24", a && a.ld);
  T("obj = objectif, jour, nombre", a && JSON.stringify(a.obj) === JSON.stringify({ c: 3, j: "2026-12-25", n: 2 }), a && JSON.stringify(a.obj));
  T("defis : lundi, avancees, faits", a && a.defis && a.defis.lundi === "2026-12-21" && JSON.stringify(a.defis.p) === "[12,1,0]" && JSON.stringify(a.defis.ok) === "[false,false,false]", a && JSON.stringify(a.defis));
  T("defis : la liste des trois, motif en anglais", a && a.defis && JSON.stringify(a.defis.l) === JSON.stringify(LISTE), a && a.defis && JSON.stringify(a.defis.l));
  T("defis : rien d'autre ne sort (jours, objJours)", a && a.defis && Object.keys(a.defis).sort().join() === "l,lundi,ok,p", a && a.defis && Object.keys(a.defis).join());
  T("les champs d'avant sont toujours la", r.j && ["p", "depuis", "s", "n", "r", "j", "b", "k", "d", "dir", "rangs", "u", "du", "c", "eo", "em", "ef", "bl", "pays"].every(k => k in r.j), r.j && Object.keys(r.j).join());
  T("auj vient juste apres eo", r.j && Object.keys(r.j).indexOf("auj") === Object.keys(r.j).indexOf("eo") + 1);

  console.log("--- Sans defis ---");
  await creer("Ben", { solved: 3, rating: 900, lastDay: "2026-12-20", bx: { c: { objectif: 5, jour: "2026-12-20", jourN: 6 } } });
  r = await fiche("Ben");
  T("defis = null, le reste est la", r.j.auj && r.j.auj.defis === null && r.j.auj.ld === "2026-12-20" && r.j.auj.obj.c === 5 && r.j.auj.obj.n === 6, JSON.stringify(r.j.auj));

  console.log("--- Sans bx ---");
  await creer("Zoe", { solved: 1, rating: 900 });
  r = await fiche("Zoe");
  T("objectif par defaut 3, jour vide, defis = null", r.j.auj && JSON.stringify(r.j.auj) === JSON.stringify({ ld: "", obj: { c: 3, j: "", n: 0 }, defis: null }), JSON.stringify(r.j.auj));

  console.log("--- Sans progression du tout ---");
  env.DB.brut.prepare("UPDATE comptes SET donnees = NULL WHERE pseudo = 'Zoe'").run();
  r = await fiche("Zoe");
  T("auj = null, la fiche s'ouvre quand meme", r.s === 200 && r.j.auj === null, r.s + " " + JSON.stringify(r.j && r.j.auj));

  console.log("--- Valeurs piegees ---");
  poser("Ben", {
    lastDay: "24/12/2026",
    bx: { c: { objectif: 9999, jour: "<b>2026</b>", jourN: -4, defis: {
      lundi: "2026-12-21T00:00", p: [5000, "x", -2, 7], ok: [1, 0, "oui", true],
      l: [{ type: "resoudre", cible: 500 }, { type: "pirate", cible: 3 }, { type: "motif", cible: 0, theme: "<script>" }, { type: "coord", cible: 2 }, null] } } }
  });
  r = await fiche("Ben");
  const p = r.j.auj;
  T("dates hors format : vides", p.ld === "" && p.obj.j === "" && p.defis.lundi === "", JSON.stringify(p));
  T("objectif borne a 100, nombre jamais negatif", p.obj.c === 100 && p.obj.n === 0, JSON.stringify(p.obj));
  T("avancees : 3 au plus, bornees entre 0 et 1000", JSON.stringify(p.defis.p) === "[1000,0,0]", JSON.stringify(p.defis.p));
  T("faits : 3 au plus, en booleens", JSON.stringify(p.defis.ok) === "[true,false,true]", JSON.stringify(p.defis.ok));
  T("liste : types inconnus retires, cibles bornees, motif douteux retire", JSON.stringify(p.defis.l) === JSON.stringify([{ type: "resoudre", cible: 100 }, { type: "motif", cible: 1 }]), JSON.stringify(p.defis.l));
  poser("Ben", { bx: { c: { defis: [1, 2, 3] } } });
  r = await fiche("Ben");
  T("defis qui n'est pas un objet : null", r.j.auj.defis === null, JSON.stringify(r.j.auj.defis));

  console.log("--- Fiche privee ---");
  const cMia = await creer("Mia", complet);
  env.DB.brut.prepare("UPDATE comptes SET prive = 1 WHERE pseudo = 'Mia'").run();
  r = await fiche("Mia");
  T("sans session : 403, rien ne sort", r.s === 403 && !(r.j && r.j.auj), r.s);
  r = await fiche("Mia", cMia);
  T("elle-meme : la fiche et son auj", r.s === 200 && r.j.prive === 1 && r.j.auj && r.j.auj.ld === "2026-12-24", r.s);

  console.log("--- Cote page : la liste des defis gardee et synchronisee ---");
  const w = await ouvrir("fr", { attente: 2500 });
  const c = w.eval("JSON.parse(JSON.stringify(defiEtat()))");
  const l = c.defis && c.defis.l;
  T("defiEtat() garde la liste des trois defis", Array.isArray(l) && l.length === 3 && l.every(d => typeof d.type === "string" && d.cible >= 1), JSON.stringify(l));
  T("la meme que defiListe(lundi)", JSON.stringify(l) === w.eval("JSON.stringify(defiListe(defiLundi()).map(d=>d.theme?{type:d.type,cible:d.cible,theme:d.theme}:{type:d.type,cible:d.cible}))"));
  T("un motif garde son nom anglais (cle de BX_THEMES)", l.filter(d => d.type === "motif").every(d => w.eval("Object.values(BX_THEMES)").includes(d.theme)));
  w.__a = { bx: { c: { defis: { lundi: "2026-12-21", p: [3, 0, 0], ok: [false, false, false], jours: [], objJours: [], l: LISTE } } } };
  w.__b = { bx: { c: { defis: { lundi: "2026-12-21", p: [1, 2, 0], ok: [false, true, false], jours: [], objJours: [] } } } };
  let o = w.eval("JSON.parse(JSON.stringify(cpFusionProg(window.__a,window.__b,null,false)))");
  T("fusion, meme semaine : la liste reste (cote local)", JSON.stringify(o.bx.c.defis.l) === JSON.stringify(LISTE) && JSON.stringify(o.bx.c.defis.p) === "[3,2,0]", JSON.stringify(o.bx.c.defis));
  o = w.eval("JSON.parse(JSON.stringify(cpFusionProg(window.__b,window.__a,null,true)))");
  T("fusion, meme semaine : la liste reste (cote distant)", JSON.stringify(o.bx.c.defis.l) === JSON.stringify(LISTE), JSON.stringify(o.bx.c.defis));
  w.__b.bx.c.defis.lundi = "2026-12-28";
  o = w.eval("JSON.parse(JSON.stringify(cpFusionProg(window.__a,window.__b,null,false)))");
  T("fusion, semaines differentes : la plus recente gagne", o.bx.c.defis.lundi === "2026-12-28" && !("l" in o.bx.c.defis), JSON.stringify(o.bx.c.defis));
  w.close();

  console.log(`\n=== ${ok} OK, ${ko} FAIL ===`);
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
