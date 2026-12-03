/* Verification automatique de chang64.
   Lancement : node tests/check_parties_gardees.js

   Ce que ce test garde (2026-12-03, decisions d'Alexandre, design/triche/) :
   les parties classees en direct sont gardees 30 jours dans la table
   parties_gardees (worker-parties/index.js, garder), pour un controle fait
   plus tard hors du serveur.
   - une partie finie = UNE ligne : coups, temps de chaque coup, joueurs,
     resultat, classement ; jamais ecrite deux fois ; la revanche a la sienne ;
   - le temps des coups ne coute aucune ligne de plus et n'est jamais envoye
     aux joueurs ; il survit au sommeil de l'objet ;
   - RIEN pour : une partie courte ou annulee, la correspondance, un eleve
     d'une Classe (mais un Club oui), un compte disparu ;
   - la fin de partie ne depend jamais de cette ecriture : table absente,
     base en panne, tables des classes absentes (alors rien n'est garde) ;
   - effacee au bout de 30 jours par le passage de chaque heure ;
   - supprimer son compte efface toutes ses parties gardees ; l'export les
     montre, sans le nom de l'adversaire. */
const path = require("path"), { pathToFileURL } = require("url");
process.removeAllListeners("warning"); process.on("warning", () => {});

let ok = 0, ko = 0;
const T = (n, c, d) => { if (c) { ok++; console.log("  OK   " + n); } else { ko++; console.log("  FAIL " + n + (d !== undefined ? "  -> " + (typeof d === "string" ? d : JSON.stringify(d)) : "")); } };

const { fausseD1 } = require("../serveur_local.js");
const { fauxCloudflare } = require("../worker-parties/faux_cloudflare.js");
const VRAI_NOW = Date.now;
let decalage = 0;
Date.now = () => VRAI_NOW() + decalage;
const avancer = ms => { decalage += ms; };
const JOUR = 864e5;
const code = n => Buffer.from(String(n).padStart(32, "x")).toString("base64url");
/* Vingt demi-coups legaux, sans prise ni echec. */
const VINGT = "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 b1d2 a7a6 h2h3 h7h6 a2a4 c5a7 d2f1 c6e7 f1g3 e7g6";

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, "..", "worker-parties", "index.js")).href);
  const compte = await import(pathToFileURL(path.join(__dirname, "..", "functions", "api", "compte", "[[route]].js")).href);
  const env = { DB: fausseD1() };
  const faux = fauxCloudflare(mod.Partie, env);
  env.PARTIES = faux.espace;
  const G = mod.Partie._garde;
  const lignes = (sql, ...a) => env.DB.brut.prepare(sql).all(...a);
  const gardees = () => lignes("SELECT * FROM parties_gardees ORDER BY fin");
  const de = id => lignes("SELECT * FROM parties_gardees WHERE partie = ? ORDER BY fin", id);

  /* Comptes crees par le serveur du compte : la meme session sert aux deux serveurs. */
  const cookies = {}, ids = {};
  async function C(methode, route, corps, qui) {
    const h = { Origin: "https://chang64.com" };
    if (corps !== undefined) h["Content-Type"] = "application/json";
    if (qui) h.Cookie = cookies[qui];
    const rep = await compte.onRequest({ request: new Request("https://chang64.com/api/compte/" + route, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) }), env, params: { route: route.split("/") } });
    const texte = await rep.text();
    let j = null; try { j = JSON.parse(texte); } catch (e) {}
    return { s: rep.status, j, texte, cookie: (rep.headers.get("Set-Cookie") || "").split(";")[0] };
  }
  for (const p of ["Anna", "Bob", "Cleo", "Dan", "Eve", "Fred", "Gus", "Hana"]) {
    const r = await C("POST", "creer", { pseudo: p, code: code(1), donnees: { progress: { solved: 20, rating: 900, days: 2 } } });
    if (r.s !== 201) throw new Error("compte " + p + " : " + r.texte);
    cookies[p] = r.cookie;
    ids[p] = lignes("SELECT id FROM comptes WHERE pseudo = ?", p)[0].id;
  }

  const appel = (methode, route, corps, qui) => mod.default.fetch(new Request("https://chang64.com/api/partie/" + route, {
    method: methode, headers: Object.assign({ Origin: "https://chang64.com", Cookie: cookies[qui] }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined
  }), env);
  async function ouvrir(id, qui) {
    const r = await mod.default.fetch(new Request("https://chang64.com/api/partie/ws?id=" + id, { headers: { Upgrade: "websocket", Origin: "https://chang64.com", Cookie: cookies[qui] } }), env);
    if (r.status !== 101) throw new Error("fil refuse : " + r.status);
    return r.webSocket;
  }
  /* Deux membres assis, rendus dans l'ordre [blancs, noirs] ; noms : qui joue quoi. */
  async function partie(cad, a, b) {
    const r = await appel("POST", "creer", { cad }, a);
    if (r.status !== 200) throw new Error("creer : " + r.status);
    const id = (await r.json()).id;
    const x = await ouvrir(id, a), y = await ouvrir(id, b);
    const aBlanc = x.dernier().moi === "b";
    return { id, B: aBlanc ? x : y, N: aBlanc ? y : x, blanc: aBlanc ? a : b, noir: aBlanc ? b : a };
  }
  /* Joue les coups ; pause (ms) avant chacun, fixe ou par coup. */
  async function jouer(g, coups, pause) {
    const l = coups.split(" ");
    for (let i = 0; i < l.length; i++) {
      avancer(typeof pause === "function" ? pause(i) : pause === undefined ? 1000 : pause);
      await faux.envoyer(g.id, i % 2 ? g.N : g.B, { t: "coup", c: l[i] });
    }
  }

  /* ------------------------------------------------------------------ */
  console.log("\n--- Une partie classee en direct : une ligne ---");
  T("la table existe dans le schema des tests", lignes("SELECT name FROM pragma_table_info('parties_gardees')").length === 11);
  T("reglages : 30 jours, 20 demi-coups au moins", G.PARTIES_GARDE === 30 * JOUR && G.PARTIES_COUPS_MIN === 20);
  let g = await partie(1, "Anna", "Bob");
  const avantCoups = faux.ecrituresDe(g.id);
  /* Le coup numero i attend (i + 1) secondes : 1 s, 2 s, ... 20 s. */
  await jouer(g, VINGT, i => (i + 1) * 1000);
  /* Mesure du 03/12 contre le Worker d'avant, meme partie : 27 lignes dans
     l'objet avant comme apres (20 coups, 1 alarme avancee, le reste a la
     creation et a la fin) ; dans la base, 4 lignes changees avant, 5 apres. */
  T("vingt coups = vingt lignes dans l'objet, plus une alarme avancee : comme avant", faux.ecrituresDe(g.id) - avantCoups === 21, faux.ecrituresDe(g.id) - avantCoups);
  {
    const h = await partie(0, "Cleo", "Dan"), av = faux.ecrituresDe(h.id);
    await jouer(h, VINGT, 0);
    T("sans pause (pendule 10+0) : vingt coups = vingt lignes, le temps des coups n'en coute aucune", faux.ecrituresDe(h.id) - av === 20, faux.ecrituresDe(h.id) - av);
    await faux.envoyer(h.id, h.B, { t: "abandon" });
    env.DB.brut.exec("DELETE FROM parties_gardees");
  }
  T("rien n'est garde tant que la partie n'est pas finie", gardees().length === 0);
  const etat = g.B.dernier();
  T("le temps des coups n'est jamais envoye aux joueurs", !("tc" in etat) && !/"tc"/.test(g.B.recus[g.B.recus.length - 1]) && !/"tc"/.test(g.N.recus[g.N.recus.length - 1]));
  const avantFin = faux.ecrituresDe(g.id);
  await faux.envoyer(g.id, g.N, { t: "abandon" });
  const fin = g.B.dernier();
  T("la partie finit comme avant (abandon, classement compte)", fin.phase === "fin" && fin.fin.r === "1-0" && fin.fin.m === "abandon" && fin.elo && fin.elo.b.d > 0, fin.fin);
  let l = gardees();
  T("une ligne, et une seule", l.length === 1, l.length);
  let x = l[0] || {};
  T("les coups, dans l'ordre", x.coups === VINGT, x.coups);
  T("un temps par coup, en dixiemes de seconde", x.temps === Array.from({ length: 20 }, (_, i) => (i + 1) * 10).join(" "), x.temps);
  T("les deux joueurs, par leur numero de compte", x.b === ids[g.blanc] && x.n === ids[g.noir], [x.b, x.n]);
  T("la cadence, le resultat et le motif", x.cad === 1 && x.res === "1-0" && x.motif === "abandon", [x.cad, x.res, x.motif]);
  T("le classement de chacun apres la partie", x.elo_b === fin.elo.b.r && x.elo_n === fin.elo.n.r && x.elo_b > x.elo_n, [x.elo_b, x.elo_n]);
  T("la date de fin et l'identifiant de la partie", x.partie === g.id && Math.abs(x.fin - Date.now()) < 5000);
  T("aucun pseudo, aucune adresse dans la ligne", !Object.values(x).some(v => typeof v === "string" && /Anna|Bob/.test(v)));
  console.log("  (mesure) fin de partie : " + (faux.ecrituresDe(g.id) - avantFin) + " ligne(s) dans l'objet, 1 ligne dans parties_gardees ; partie entiere de 20 coups : " + faux.ecrituresDe(g.id) + " lignes dans l'objet");
  const obj = faux.objets.get(g.id).instance;
  await obj.garder(env.DB, obj.p);
  await obj.garder(env.DB, obj.p);
  T("la meme partie n'est jamais ecrite deux fois", gardees().length === 1);

  console.log("\n--- La revanche a sa propre ligne ; le sommeil de l'objet ne perd rien ---");
  await faux.envoyer(g.id, g.B, { t: "revanche" });
  await faux.envoyer(g.id, g.N, { t: "revanche" });
  T("revanche lancee, compteur de temps remis a zero", g.B.dernier().phase === "debut" && faux.objets.get(g.id).instance.p.tc.length === 0);
  const r2 = { id: g.id, B: g.N, N: g.B };   /* couleurs inversees */
  await jouer(r2, VINGT.split(" ").slice(0, 10).join(" "), 2000);
  faux.dormir();
  await jouer(r2, VINGT.split(" ").slice(10).join(" "), 3000);
  await faux.envoyer(g.id, r2.B, { t: "nulle" });
  await faux.envoyer(g.id, r2.N, { t: "nulle" });
  l = de(g.id);
  T("deux lignes pour la meme adresse : la partie et sa revanche", l.length === 2 && l[1].res === "1/2" && l[1].motif === "accord", l.map(y => y.res));
  T("couleurs inversees dans la revanche", l.length === 2 && l[1].b === l[0].n && l[1].n === l[0].b);
  T("les temps d'avant le sommeil sont la", l.length === 2 && l[1].temps === Array(10).fill(20).concat(Array(10).fill(30)).join(" "), l[1] && l[1].temps);

  console.log("\n--- Ce qui n'est jamais garde ---");
  let n0 = gardees().length;
  g = await partie(1, "Cleo", "Dan");
  await jouer(g, "f2f3 e7e5 g2g4 d8h4");
  T("une partie courte (mat en 4 demi-coups) compte pour le classement mais n'est pas gardee", g.B.dernier().phase === "fin" && g.B.dernier().elo && gardees().length === n0);
  g = await partie(1, "Cleo", "Dan");
  await jouer(g, VINGT.split(" ").slice(0, 19).join(" "));
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  T("19 demi-coups : pas gardee", g.B.dernier().phase === "fin" && gardees().length === n0);
  g = await partie(1, "Cleo", "Dan");
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  T("une partie annulee avant le premier coup : pas gardee", g.B.dernier().fin.m === "annulee" && gardees().length === n0);
  /* Correspondance : invitation, 20 coups, abandon. */
  let r = await appel("POST", "creer", { cad: 6, adv: "Dan" }, "Cleo");
  const idCorr = (await r.json()).id;
  await appel("POST", "accepter", { id: idCorr }, "Dan");
  const cx = await ouvrir(idCorr, "Cleo"), cy = await ouvrir(idCorr, "Dan");
  const gc = cx.dernier().moi === "b" ? { id: idCorr, B: cx, N: cy } : { id: idCorr, B: cy, N: cx };
  await jouer(gc, VINGT);
  await faux.envoyer(idCorr, gc.N, { t: "abandon" });
  T("une partie par correspondance de 20 coups : finie, jamais gardee", gc.B.dernier().phase === "fin" && gc.B.dernier().coups.length === 20 && gardees().length === n0, gc.B.dernier().phase);
  T("...et son temps par coup n'est meme pas note", !(faux.objets.get(idCorr).instance.p.tc || []).length);

  console.log("\n--- Eleves d'une Classe : jamais ; un Club : oui ---");
  const maintenant = Date.now();
  env.DB.brut.prepare("INSERT INTO groupes (id, prof, sorte, code, ouvert, cree, vu) VALUES (1, ?, 1, 'CLASSE', 1, ?, ?)").run(ids.Eve, maintenant, maintenant);
  env.DB.brut.prepare("INSERT INTO groupes (id, prof, sorte, code, ouvert, cree, vu) VALUES (2, ?, 2, 'CLUBBB', 1, ?, ?)").run(ids.Eve, maintenant, maintenant);
  env.DB.brut.prepare("INSERT INTO groupes_membres (groupe_id, compte_id, cree) VALUES (1, ?, ?)").run(ids.Fred, maintenant);
  env.DB.brut.prepare("INSERT INTO groupes_membres (groupe_id, compte_id, cree) VALUES (2, ?, ?)").run(ids.Gus, maintenant);
  const complete = async (a, b) => { const p = await partie(1, a, b); await jouer(p, VINGT); await faux.envoyer(p.id, p.B, { t: "abandon" }); return p; };
  /* Fred est eleve : il ne joue que contre son enseignante (Eve) ; l'invitation passe par le lien. */
  g = await complete("Eve", "Fred");
  T("un eleve contre son enseignante : la partie compte, rien n'est garde", g.N.dernier().phase === "fin" && g.N.dernier().elo && de(g.id).length === 0);
  g = await complete("Gus", "Hana");
  T("un membre d'un Club : gardee comme tout le monde", de(g.id).length === 1);
  g = await complete("Eve", "Hana");
  T("l'enseignante contre un autre adulte : gardee", de(g.id).length === 1);
  env.DB.brut.prepare("DELETE FROM groupes_membres WHERE compte_id = ?").run(ids.Fred);
  g = await complete("Eve", "Fred");
  T("l'eleve sorti de sa classe : ses parties suivantes sont gardees", de(g.id).length === 1);

  console.log("\n--- La fin de partie ne depend jamais de cette ecriture ---");
  /* Un compte disparait pendant la partie. */
  g = await partie(1, "Gus", "Hana");
  await jouer(g, VINGT);
  const sauve = lignes("SELECT * FROM comptes WHERE id = ?", ids.Hana)[0];
  env.DB.brut.prepare("DELETE FROM comptes WHERE id = ?").run(ids.Hana);
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  T("un compte disparu avant la fin : la partie finit, rien n'est garde", g.B.dernier().phase === "fin" && de(g.id).length === 0);
  env.DB.brut.prepare("INSERT INTO comptes (" + Object.keys(sauve).join(", ") + ") VALUES (" + Object.keys(sauve).map(() => "?").join(", ") + ")").run(...Object.values(sauve));
  /* Une partie commencee avant la mise en ligne : pas de temps pour ses premiers coups. */
  g = await partie(1, "Gus", "Hana");
  await jouer(g, VINGT.split(" ").slice(0, 6).join(" "));
  const o = faux.objets.get(g.id), vieux = JSON.parse(o.donnees.get("p"));
  delete vieux.tc; o.donnees.set("p", JSON.stringify(vieux)); faux.dormir();
  await jouer({ id: g.id, B: g.B, N: g.N }, VINGT.split(" ").slice(6).join(" "));
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  l = de(g.id);
  T("partie commencee avant la mise en ligne : gardee, sans temps (jamais des temps decales)", l.length === 1 && l[0].temps === "" && l[0].coups === VINGT, l[0] && l[0].temps);
  /* L'ecriture part sans retenir la suite quand waitUntil existe. */
  g = await partie(1, "Gus", "Hana");
  await jouer(g, VINGT);
  const parties_ = [];
  faux.objets.get(g.id).ctx.waitUntil = p => { parties_.push(p); };
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  await Promise.all(parties_);
  T("avec waitUntil, l'ecriture est confiee au serveur sans retenir la fin de partie", parties_.length === 1 && de(g.id).length === 1, parties_.length);
  delete faux.objets.get(g.id).ctx.waitUntil;
  /* La base refuse cette ecriture-la. */
  const vraiPrepare = env.DB.prepare;
  let refus = 0;
  env.DB.prepare = sql => { if (/parties_gardees/.test(sql)) { refus++; throw new Error("base en panne"); } return vraiPrepare(sql); };
  g = await partie(1, "Gus", "Hana");
  await jouer(g, VINGT);
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  T("la base refuse : la partie finit quand meme, classement compte, aucun message d'erreur", refus === 1 && g.B.dernier().phase === "fin" && g.B.dernier().t === "etat" && !!g.B.dernier().elo && g.N.dernier().t === "etat", [refus, g.B.dernier().t]);
  env.DB.prepare = sql => { if (/parties_gardees/.test(sql)) { const s = vraiPrepare(sql); return { bind: (...a) => ({ run: async () => { refus++; throw new Error("limite du jour"); } }) }; } return vraiPrepare(sql); };
  g = await partie(1, "Gus", "Hana");
  await jouer(g, VINGT);
  await faux.envoyer(g.id, g.B, { t: "abandon" });
  T("la base refuse au moment d'ecrire : pareil", refus === 2 && g.B.dernier().phase === "fin" && g.B.dernier().t === "etat" && !!g.B.dernier().elo);
  env.DB.prepare = vraiPrepare;

  console.log("\n--- Effacement : 30 jours, suppression du compte, export ---");
  n0 = gardees().length;
  const cible = gardees()[0];
  env.DB.brut.prepare("UPDATE parties_gardees SET fin = ? WHERE fin = ? AND partie = ?").run(Date.now() - 29 * JOUR, cible.fin, cible.partie);
  await mod.default.scheduled({ cron: "17 * * * *" }, env);
  T("une partie de 29 jours reste", gardees().length === n0);
  env.DB.brut.prepare("UPDATE parties_gardees SET fin = ? WHERE partie = ? AND fin < ?", ).run(Date.now() - 30 * JOUR - 60e3, cible.partie, Date.now() - 28 * JOUR);
  await mod.default.scheduled({ cron: "17 * * * *" }, env);
  T("le passage de chaque heure efface celle de plus de 30 jours, et elle seule", gardees().length === n0 - 1 && !gardees().some(y => y.fin < Date.now() - 30 * JOUR), gardees().length - n0);
  /* Export : Hana voit ses parties, sans le nom de l'adversaire. */
  const nHana = lignes("SELECT COUNT(*) AS n FROM parties_gardees WHERE b = ?1 OR n = ?1", ids.Hana)[0].n;
  r = await C("GET", "exporter", undefined, "Hana");
  const ex = r.j && r.j.parties_gardees_30_jours;
  T("l'export montre ses parties gardees", r.s === 200 && Array.isArray(ex) && ex.length === nHana && nHana >= 3, [r.s, ex && ex.length, nHana]);
  T("...avec sa couleur, les coups et les temps, sans le nom de l'adversaire", !!ex && ex.every(y => /^(blancs|noirs)$/.test(y.couleur) && y.coups === VINGT && typeof y.dixiemes_de_seconde_par_coup === "string" && !/Gus|Eve/.test(JSON.stringify(y))), ex && ex[0]);
  /* Suppression : toutes les parties de Hana partent, celles des autres restent. */
  const sansHana = lignes("SELECT COUNT(*) AS n FROM parties_gardees WHERE b <> ?1 AND n <> ?1", ids.Hana)[0].n;
  r = await C("POST", "supprimer", { code: code(1) }, "Hana");
  T("supprimer son compte efface toutes ses parties gardees, tout de suite", r.s === 200 && lignes("SELECT COUNT(*) AS n FROM parties_gardees WHERE b = ?1 OR n = ?1", ids.Hana)[0].n === 0, r.s);
  T("...et laisse celles des autres", gardees().length === sansHana && sansHana >= 2, [gardees().length, sansHana]);

  console.log("\n--- Sans les tables : rien n'est garde, rien ne casse ---");
  /* Les tables des classes absentes : on ne peut pas savoir qui est eleve, donc on ne garde rien. */
  n0 = gardees().length;
  env.DB.brut.exec("ALTER TABLE groupes_membres RENAME TO groupes_membres_x");
  g = await complete("Anna", "Bob");
  T("tables des classes absentes : la partie finit, rien n'est garde (prudence)", g.B.dernier().phase === "fin" && !!g.B.dernier().elo && gardees().length === n0);
  env.DB.brut.exec("ALTER TABLE groupes_membres_x RENAME TO groupes_membres");
  env.DB.brut.exec("DROP TABLE parties_gardees");
  g = await complete("Anna", "Bob");
  T("table parties_gardees absente (Worker deploye avant le SQL) : la partie finit comme avant", g.B.dernier().phase === "fin" && g.B.dernier().t === "etat" && !!g.B.dernier().elo);
  let plante = false;
  try { await mod.default.scheduled({ cron: "17 * * * *" }, env); } catch (e) { plante = true; }
  T("...et le passage de chaque heure ne plante pas", !plante);
  r = await C("GET", "exporter", undefined, "Anna");
  T("...l'export marche (liste vide)", r.s === 200 && Array.isArray(r.j.parties_gardees_30_jours) && r.j.parties_gardees_30_jours.length === 0);
  r = await C("POST", "supprimer", { code: code(1) }, "Anna");
  T("...la suppression d'un compte aussi", r.s === 200 && lignes("SELECT COUNT(*) AS n FROM comptes WHERE id = ?", ids.Anna)[0].n === 0);

  console.log("\n" + ok + " OK, " + ko + " FAIL");
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
