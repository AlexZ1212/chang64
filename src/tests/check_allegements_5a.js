/* Verification automatique de chang64.
   Lancement : node tests/check_allegements_5a.js
   Le site doit avoir ete construit au prealable : node build_site.js

   Ce que ce test garde (2026-11-29, lot 5A du plan « capacite a grandir ») :
   1. Le rythme des invitations (guet.js), sur une horloge simulee, dans la
      vraie page francaise : 30 s sur Jouer, 2 min ailleurs, 5 min apres un
      quart d'heure sans geste (et verification au premier geste), rien de
      regulier sans ami ni partie en cours, mais toujours une verification a
      l'arrivee sur Jouer et au retour sur l'onglet. Une invitation finit par
      s'afficher ; les parties par correspondance et la cle des notifications
      arrivent toujours par la meme requete.
   2. Les resultats d'exercices en un lot (resultats_lot.js) : rien ne part
      avant la sortie de la page, un seul envoi a la sortie, un lot plein part
      aussitot, une page tuee laisse sa liste au stockage et la visite
      suivante l'envoie, un lot repris ailleurs ne repart pas d'ici, repli sur
      fetch sans sendBeacon.
   3. Le serveur (functions/api/resultat.js) sur une vraie base SQLite : les
      deux formes acceptees, un lot renvoye n'est compte qu'une fois, un
      exercice cite deux fois dans un lot non plus, taille maximale, envois
      mal formes refuses, au plus deux requetes D1 par lot, et un lot dont
      l'ecriture a echoue est compte quand il revient. */
const fs = require("fs"), path = require("path"), { JSDOM, VirtualConsole } = require("jsdom");
const { horloge } = require("./outils/horloge_simulee.js");
const SITE = path.join(__dirname, "..", "site");
const S = 1000, MIN = 60 * S;
let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); } };

/* La page francaise, avec une horloge simulee et un faux serveur que le test regle. */
function ouvrir(o) {
  o = o || {};
  const html = require("./outils/page_langue.js").lire(path.join(SITE, "fr", "index.html"));
  const s = { appels: [], balises: [], amis: o.amis || [], corr: o.corr || [], liste: [], push: "cle-test", balise: o.balise !== false };
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://chang64.com/fr/", virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      s.h = horloge(w);
      if (o.membre) w.localStorage.setItem("chang64:compte", JSON.stringify({ pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 }));
      for (const [k, v] of Object.entries(o.stockage || {})) w.localStorage.setItem(k, v);
      const rep = (statut, j) => Promise.resolve({ ok: statut >= 200 && statut < 300, status: statut, json: () => Promise.resolve(j) });
      w.fetch = (u, opt) => {
        const p = new URL(u, "https://chang64.com/").pathname;
        if (p.startsWith("/api/")) {
          s.appels.push({ route: p, t: s.h.maintenant(), corps: opt && opt.body });
          if (p === "/api/partie/invitations") return rep(200, { liste: s.liste, corr: s.corr, push: s.push });
          if (p === "/api/compte/amis") return rep(200, { amis: s.amis, demandes: [], envoyees: [] });
          return rep(200, {});
        }
        const f = path.join(SITE, decodeURIComponent(p));
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return rep(404, null);
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))) });
      };
      w.navigator.sendBeacon = s.balise ? (u, b) => { s.balises.push({ url: u, blob: b, t: s.h.maintenant() }); return true; } : undefined;
    }
  });
  s.w = dom.window; s.d = dom.window.document;
  s.inv = () => s.appels.filter(a => a.route === "/api/partie/invitations");
  s.cacher = vrai => {
    Object.defineProperty(s.d, "hidden", { value: vrai, configurable: true });
    Object.defineProperty(s.d, "visibilityState", { value: vrai ? "hidden" : "visible", configurable: true });
    s.d.dispatchEvent(new s.w.Event("visibilitychange"));
  };
  s.toucher = () => s.w.dispatchEvent(new s.w.Event("pointerdown"));
  return s;
}
/* Les instants (en secondes depuis t0) des verifications d'invitations. */
const instants = (s, t0) => s.inv().filter(a => a.t > t0).map(a => Math.round((a.t - t0) / S));
const ecarts = l => l.slice(1).map((x, k) => x - l[k]);

(async () => {
  console.log("\n--- Invitations : la regle (guetDelai) ---");
  {
    const s = ouvrir({});
    const g = st => s.w.eval("guetDelai(" + JSON.stringify(st) + ")");
    T("30 s sur Jouer", g({ jouer: true, inactif: 0, seul: false }) === 30 * S);
    T("2 min ailleurs", g({ jouer: false, inactif: 0, seul: false }) === 2 * MIN);
    T("5 min apres un quart d'heure sans geste, sur Jouer comme ailleurs", g({ jouer: true, inactif: 15 * MIN, seul: false }) === 5 * MIN && g({ jouer: false, inactif: 20 * MIN, seul: false }) === 5 * MIN);
    T("encore 30 s a 14 min 59 sans geste", g({ jouer: true, inactif: 15 * MIN - 1, seul: false }) === 30 * S);
    T("aucune verification reguliere sans ami ni partie", s.w.eval("guetDelai({jouer:true,inactif:0,seul:true})===Infinity"));
    T("les ecrans de Jouer : Jouer, contre l'ordinateur, contre un ami", JSON.stringify(s.w.eval("GUET_ECRANS_JOUER")) === '["jouer","play","friend"]');
    
  }

  console.log("\n--- Invitations : un membre avec un ami ---");
  {
    const s = ouvrir({ membre: true, amis: [{ p: "Bob", m: true }] }), w = s.w;
    let cles = [], corrRecus = 0;
    await s.h.avancer(8 * S);
    w.notifsCle = c => cles.push(c);
    const corrRecuAvant = w.corrRecu; w.corrRecu = l => { corrRecus++; return corrRecuAvant(l); };
    T("une verification a l'arrivee", s.inv().length >= 1, s.inv().length);
    T("la liste d'amis est lue (le rythme en depend)", s.w.eval("!!(cpaListe&&cpListe(cpaListe.amis).length)"));
    w.eval("setMode('jouer')"); await s.h.avancer(S);
    let t0 = s.h.maintenant();
    for (let m = 0; m < 5; m++) { s.toucher(); await s.h.avancer(MIN); }
    let l = instants(s, t0);
    T("sur Jouer : toutes les 30 s (a 5 s pres)", l.length >= 9 && l.length <= 11 && ecarts(l).every(e => e >= 30 && e <= 35), l.join(" "));
    T("chaque verification donne aussi la correspondance et la cle des notifications", corrRecus >= l.length && cles.length >= l.length && cles.every(c => c === "cle-test"), corrRecus + " / " + cles.length + " / " + l.length);
    w.eval("setMode('puzzles')");
    t0 = s.h.maintenant();
    for (let m = 0; m < 10; m++) { s.toucher(); await s.h.avancer(MIN); }
    l = instants(s, t0);
    T("ailleurs : toutes les 2 min", l.length >= 4 && l.length <= 5 && ecarts(l).every(e => e >= 120 && e <= 125), l.join(" "));
    /* Retour sur Jouer : verification aussitot (« jouer » par corr.js, une seule requete). */
    s.h.avancer(20 * S); await s.h.avancer(0);
    const n0 = s.inv().length; w.eval("setMode('jouer')"); await s.h.avancer(S);
    T("retour sur Jouer : une verification aussitot, une seule", s.inv().length === n0 + 1, s.inv().length - n0);
    const n1 = s.inv().length; w.eval("setMode('puzzles')"); await s.h.avancer(25 * S); w.eval("setMode('play')"); await s.h.avancer(S);
    T("retour sur la partie contre l'ordinateur : aussi", s.inv().length === n1 + 1, s.inv().length - n1);
    /* Un quart d'heure sans geste, sur les exercices. */
    w.eval("setMode('puzzles')");
    t0 = s.h.maintenant();
    await s.h.avancer(40 * MIN);
    l = instants(s, t0);
    const apres15 = l.filter(x => x > 16 * 60);
    T("sans geste : 2 min, puis 5 min passe le quart d'heure", ecarts(apres15).length >= 3 && ecarts(apres15).every(e => e >= 300 && e <= 305) && l.filter(x => x < 14 * 60).length >= 6, l.join(" "));
    const n2 = s.inv().length; s.toucher(); await s.h.avancer(6 * S);
    T("au premier geste, verification aussitot (le delai normal est passe)", s.inv().length === n2 + 1, s.inv().length - n2);
    /* Onglet cache : rien ; retour : verification aussitot. */
    s.cacher(true); const n3 = s.inv().length; await s.h.avancer(10 * MIN);
    T("onglet cache : aucune verification", s.inv().length === n3, s.inv().length - n3);
    s.cacher(false); await s.h.avancer(S);
    T("onglet de retour : une verification aussitot", s.inv().length === n3 + 1, s.inv().length - n3);
    /* Une invitation arrive : la fenetre s'ouvre au passage suivant (2 min ici). */
    s.d.getElementById("bravo").hidden = true;   /* une fenetre de felicitations a pu s'ouvrir en route */
    s.liste = [{ id: "abcdefghjkmn", p: "Bob", cad: 1, coul: "h", cree: s.h.maintenant() }];
    let vue = -1;
    for (let k = 0; k < 30 && vue < 0; k++) { s.toucher(); await s.h.avancer(5 * S); if (!s.d.getElementById("duel").hidden) vue = (k + 1) * 5; }
    T("une invitation en direct s'affiche dans les 2 min, ailleurs que sur Jouer", vue > 0 && vue <= 125 && /Bob/.test(s.d.getElementById("duelTitre").textContent), vue);
    
  }

  console.log("\n--- Invitations : felicitations a l'ecran ---");
  {
    const s = ouvrir({ membre: true, amis: [{ p: "Bob", m: true }] }), w = s.w;
    await s.h.avancer(8 * S);
    w.eval("setMode('puzzles')"); await s.h.avancer(3 * MIN);
    s.liste = [{ id: "abcdefghjkmp", p: "Bob", cad: 1, coul: "h", cree: s.h.maintenant() }];
    s.d.getElementById("bravo").hidden = false;
    const t0 = s.h.maintenant();
    for (let k = 0; k < 30; k++) { s.toucher(); await s.h.avancer(5 * S); }
    const l = instants(s, t0);
    T("une invitation cachee par les felicitations : on repasse toutes les 30 s", ecarts(l).length >= 2 && ecarts(l).every(e => e >= 30 && e <= 35), l.join(" "));
    s.d.getElementById("bravo").hidden = true;
    for (let k = 0; k < 8 && s.d.getElementById("duel").hidden; k++) await s.h.avancer(5 * S);
    T("puis elle s'affiche", !s.d.getElementById("duel").hidden);
    
  }

  console.log("\n--- Invitations : un membre sans ami ni partie ---");
  {
    const s = ouvrir({ membre: true, amis: [] }), w = s.w;
    await s.h.avancer(8 * S);
    T("une verification a l'arrivee", s.inv().length >= 1);
    w.eval("setMode('jouer')"); await s.h.avancer(S);
    const n0 = s.inv().length, t0 = s.h.maintenant();
    for (let m = 0; m < 20; m++) { s.toucher(); await s.h.avancer(MIN); }
    T("20 min sur Jouer : aucune verification reguliere", s.inv().length === n0, instants(s, t0).join(" "));
    w.eval("setMode('puzzles')"); await s.h.avancer(MIN);
    const n1 = s.inv().length; w.eval("setMode('jouer')"); await s.h.avancer(S);
    T("retour sur Jouer : une verification", s.inv().length === n1 + 1, s.inv().length - n1);
    s.cacher(true); await s.h.avancer(MIN); const n2 = s.inv().length; s.cacher(false); await s.h.avancer(S);
    T("retour sur l'onglet : une verification", s.inv().length === n2 + 1, s.inv().length - n2);
    /* Une invitation par correspondance arrive a la verification suivante :
       la partie compte, le rythme reprend. */
    s.corr = [{ id: "corrcorrcorr", s: "invite", adv: "Zoe", cad: 7, coul: "b", ech: s.h.maintenant() + 7 * 864e5, h: s.h.maintenant() }];
    w.eval("setMode('puzzles')"); await s.h.avancer(MIN); w.eval("setMode('jouer')"); await s.h.avancer(S);
    T("l'invitation par correspondance est dans la liste", w.eval("corrParties.length") === 1);
    const t1 = s.h.maintenant();
    for (let m = 0; m < 3; m++) { s.toucher(); await s.h.avancer(MIN); }
    T("une partie (ou invitation) en cours : le rythme de Jouer reprend", instants(s, t1).length >= 5, instants(s, t1).join(" "));
    
  }

  console.log("\n--- Invitations : un visiteur sans compte ---");
  {
    const s = ouvrir({});
    for (const m of ["jouer", "puzzles", "jouer"]) { s.w.eval("setMode('" + m + "')"); await s.h.avancer(5 * MIN); }
    T("aucune requete d'invitations", s.inv().length === 0, s.inv().length);
    
  }

  console.log("\n--- Resultats : un lot par seance ---");
  {
    const s = ouvrir({}), w = s.w;
    await s.h.avancer(4 * S);
    const noter = (id, r) => w.eval("puzzle={id:'" + id + "'};noterPremierEssai(" + r + ")");
    noter("p11", true); noter("p12", false); noter("p11", false); noter("p13", true);
    const cle = "chang64:resultats:" + w.eval("RL_ONGLET");
    const garde = JSON.parse(w.localStorage.getItem(cle) || "null");
    T("rien ne part pendant la seance", s.balises.length === 0 && s.appels.filter(a => a.route === "/api/resultat").length === 0);
    T("la liste attend dans le stockage (un exercice une seule fois)", garde && JSON.stringify(garde.r) === '[["p11",1],["p12",0],["p13",1]]', garde);
    s.cacher(true);
    const b = s.balises[0], c = b ? JSON.parse(await b.blob.text()) : {};
    T("a la sortie : un seul envoi, par sendBeacon, vers /api/resultat", s.balises.length === 1 && b.url === "/api/resultat");
    T("le lot : un numero et la liste", JSON.stringify(Object.keys(c)) === '["l","r"]' && /^[a-z0-9]{6,24}$/.test(c.l) && JSON.stringify(c.r) === JSON.stringify(garde.r), c);
    T("la liste quitte le stockage une fois partie", w.localStorage.getItem(cle) === null);
    w.dispatchEvent(new w.Event("pagehide"));
    T("pagehide juste apres : rien ne repart", s.balises.length === 1);
    s.cacher(false); noter("p14", true); w.dispatchEvent(new w.Event("pagehide"));
    const c2 = s.balises[1] ? JSON.parse(await s.balises[1].blob.text()) : {};
    T("un nouveau resultat, puis pagehide : un deuxieme lot, avec un autre numero", s.balises.length === 2 && JSON.stringify(c2.r) === '[["p14",1]]' && c2.l !== c.l, c2);
    /* Lot plein. */
    s.cacher(false);
    w.eval("for(let k=1;k<=99;k++)resultatNoter('p'+(1000+k),k%2)");
    T("99 resultats : rien ne part", s.balises.length === 2);
    w.eval("resultatNoter('p2000',1)");
    const c3 = s.balises[2] ? JSON.parse(await s.balises[2].blob.text()) : {};
    T("le 100e : le lot part aussitot, plein", s.balises.length === 3 && c3.r.length === 100 && w.eval("RL_MAX") === 100, c3.r && c3.r.length);
    /* Un autre onglet a repris la liste de celui-ci : elle ne repart pas d'ici. */
    w.eval("resultatNoter('p3000',1)"); w.localStorage.removeItem(cle);
    s.cacher(true);
    T("liste reprise par un autre onglet : rien ne repart d'ici", s.balises.length === 3, s.balises.length);
    
  }

  console.log("\n--- Resultats : une page tuee, puis la visite suivante ---");
  {
    const a = ouvrir({}), wa = a.w;
    await a.h.avancer(4 * S);
    wa.eval("resultatNoter('p21',1);resultatNoter('p22',0)");
    const cle = "chang64:resultats:" + wa.eval("RL_ONGLET"), garde = wa.localStorage.getItem(cle);
    const lot = JSON.parse(garde).l;
    /* tuee : ni visibilitychange ni pagehide, et son horloge ne tourne plus. Les fenetres ne sont jamais fermees : une promesse en vol planterait sur une fenetre fermee. */
    T("la page tuee n'a rien envoye", a.balises.length === 0);
    const b = ouvrir({ stockage: { [cle]: garde, "chang64:resultats:abimeabime": "{pas du json" } }), wb = b.w;
    await b.h.avancer(2 * S);
    T("la visite suivante n'envoie pas tout de suite", b.balises.length === 0);
    await b.h.avancer(2 * S);
    const c = b.balises[0] ? JSON.parse(await b.balises[0].blob.text()) : {};
    T("puis renvoie la liste laissee, avec son numero de lot", b.balises.length === 1 && c.l === lot && JSON.stringify(c.r) === '[["p21",1],["p22",0]]', c);
    T("la liste reprise et la cle abimee quittent le stockage", wb.localStorage.getItem(cle) === null && wb.localStorage.getItem("chang64:resultats:abimeabime") === null);
    
  }

  console.log("\n--- Resultats : sans sendBeacon ---");
  {
    const s = ouvrir({ balise: false }), w = s.w;
    await s.h.avancer(4 * S);
    w.eval("resultatNoter('p31',1)");
    s.cacher(true);
    const e = s.appels.filter(a => a.route === "/api/resultat");
    T("repli sur fetch, un seul envoi", e.length === 1 && JSON.stringify(JSON.parse(e[0].corps).r) === '[["p31",1]]', e.length);
    
  }

  console.log("\n--- Serveur : /api/resultat, les deux formes ---");
  {
    const { DatabaseSync } = require("node:sqlite");
    const base = new DatabaseSync(":memory:");
    base.exec("CREATE TABLE resultats (id TEXT PRIMARY KEY, essais INTEGER NOT NULL DEFAULT 0, reussites INTEGER NOT NULL DEFAULT 0)");
    let requetes = 0, panne = false;
    /* Une fausse D1 au-dessus d'une vraie SQLite : prepare/bind/run et batch (une transaction). */
    const prep = sql => ({ sql, a: [], bind(...a) { this.a = a; return this; }, async run() { requetes++; base.prepare(sql).run(...this.a); return {}; } });
    const DB = { prepare: prep, async batch(l) {
      requetes += l.length;
      if (panne) throw new Error("D1 indisponible");
      base.exec("BEGIN"); try { for (const p of l) base.prepare(p.sql).run(...p.a); base.exec("COMMIT"); } catch (e) { base.exec("ROLLBACK"); throw e; }
      return []; } };
    const magasin = new Map();
    const caches = { default: { match: async r => magasin.get(r.url), put: async (r, v) => { magasin.set(r.url, v); }, delete: async r => magasin.delete(r.url) } };
    const src = fs.readFileSync(path.join(SITE, "functions", "api", "resultat.js"), "utf8").replace(/^export /gm, "");
    const { onRequestPost } = new Function("caches", src + "\nreturn { onRequestPost };")(caches);
    const poster = (corps, env) => onRequestPost({ request: new Request("https://chang64.com/api/resultat", { method: "POST", body: typeof corps === "string" ? corps : JSON.stringify(corps) }), env: env || { DB } });
    const ligne = id => base.prepare("SELECT essais, reussites FROM resultats WHERE id = ?").get(id);
    const vu = id => { const l = ligne(id); return l ? l.essais + "/" + l.reussites : "-"; };

    T("ancienne forme : comptee", (await poster({ id: "p5", ok: 1 })).status === 204 && vu("p5") === "1/1");
    T("ancienne forme : chaque envoi compte (aucun numero pour les reconnaitre)", (await poster({ id: "p5", ok: 0 })).status === 204 && vu("p5") === "2/1");
    T("ancienne forme : toujours limitee a 200 caracteres", (await poster(JSON.stringify({ id: "p1", ok: 1, x: "a".repeat(300) }))).status === 413);
    requetes = 0;
    const r1 = await poster({ l: "abcdefgh0", r: [["p5", 1], ["p6", 0], ["p7", 1], ["p6", 1]] });
    T("lot : accepte", r1.status === 204, r1.status);
    T("lot : chaque exercice compte une fois, le premier resultat cite garde", vu("p5") === "3/2" && vu("p6") === "1/0" && vu("p7") === "1/1", [vu("p5"), vu("p6"), vu("p7")]);
    T("lot : une seule requete D1 pour 3 exercices", requetes === 1, requetes);
    for (let k = 0; k < 3; k++) await poster({ l: "abcdefgh0", r: [["p5", 1], ["p6", 0], ["p7", 1]] });
    T("lot renvoye trois fois : compte une seule fois", vu("p5") === "3/2" && vu("p6") === "1/0" && vu("p7") === "1/1" && requetes === 1, [vu("p5"), requetes]);
    /* Deux envois du meme lot a la meme milliseconde pourraient passer tous
       les deux (le cache n'est pas une serrure) : seul cas restant, deux
       onglets ouverts au meme instant qui reprennent le meme orphelin. */
    await poster({ l: "abcdefgh2", r: [["p5", 0]] });
    T("un autre numero de lot : compte", vu("p5") === "4/2", vu("p5"));
    requetes = 0;
    const plein = Array.from({ length: 100 }, (_, k) => ["p" + (100 + k), k % 2]);
    T("lot de 100 : accepte", (await poster({ l: "pleinplein", r: plein })).status === 204);
    T("lot de 100 : deux requetes D1 (50 resultats chacune, 100 valeurs liees)", requetes === 2 && vu("p100") === "1/0" && vu("p199") === "1/1", requetes);
    T("lot de 101 : refuse", (await poster({ l: "tropplein", r: plein.concat([["p9", 1]]) })).status === 413);
    for (const [nom, corps, statut] of [
      ["sans numero de lot", { r: [["p1", 1]] }, 400], ["numero de lot trop court", { l: "abc", r: [["p1", 1]] }, 400],
      ["numero de lot injecte", { l: "a'; DROP TABLE resultats;--", r: [["p1", 1]] }, 400],
      ["liste vide", { l: "abcdefgh3", r: [] }, 400], ["identifiant hors format", { l: "abcdefgh3", r: [["x1", 1]] }, 400],
      ["identifiant injecte", { l: "abcdefgh3", r: [["p1'; DROP TABLE resultats;--", 1]] }, 400],
      ["issue hors 0/1", { l: "abcdefgh3", r: [["p1", 2]] }, 400], ["issue en texte", { l: "abcdefgh3", r: [["p1", "1"]] }, 400],
      ["element qui n'est pas une paire", { l: "abcdefgh3", r: [{ id: "p1", ok: 1 }] }, 400],
      ["corps trop long", { l: "abcdefgh3", r: [["p1", 1]], x: "a".repeat(5000) }, 413]]) {
      const r = await poster(corps);
      T("refuse : " + nom, r.status === statut, r.status);
    }
    T("rien d'ecrit par les refus", !ligne("p1") && !ligne("p9"));
    T("aucun lot refuse n'est note comme recu", ![...magasin.keys()].some(k => /abcdefgh3|tropplein/.test(k)));
    panne = true;
    T("panne de la base : 503", (await poster({ l: "abcdefgh4", r: [["p40", 1]] })).status === 503);
    panne = false;
    T("le meme lot, renvoye apres la panne : compte", (await poster({ l: "abcdefgh4", r: [["p40", 1]] })).status === 204 && vu("p40") === "1/1", vu("p40"));
    T("sans base liee : 503", (await poster({ l: "abcdefgh5", r: [["p1", 1]] }, {})).status === 503);
    T("la base ne garde que les compteurs : aucune ligne pour les lots", !base.prepare("SELECT id FROM resultats WHERE id NOT LIKE 'p%'").all().length);
  }

  console.log("\n=== " + ok + " OK, " + ko + " FAIL ===");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.log("  FAIL plantage -> " + e.stack); console.log("\n=== " + ok + " OK, " + (ko + 1) + " FAIL ==="); process.exit(1); });
