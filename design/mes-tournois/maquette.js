/* Maquette de « Mes tournois » (menu, 2026-12-01). A coller dans la console
   du site construit (src/site, servi par serveur_local.js) : elle remplace
   les reponses du serveur par des donnees inventees, pose un membre connecte
   et ouvre la vue. Rien n'est envoye au serveur.
   Usage : await MTQ("vide") ; cas : vide, plusieurs, avenir, encours, prive, classe, classement. */
(function () {
  const H = Date.now(), J = 864e5;
  /* Le prochain samedi 17 h a Paris (16 h UTC en hiver). Pour « avenir » et
     « encours », le serveur invente dit qu il est samedi (champ h) : la page
     compte contre l heure du serveur. */
  const samedi = (() => { const d = new Date(H); d.setUTCHours(16, 0, 0, 0); while (d.getUTCDay() !== 6 || d.getTime() < H) d.setTime(d.getTime() + J); return d.getTime(); })();
  const idDe = ms => new Date(ms).toISOString().slice(0, 10) + "-17";
  const prochain = deb => ({ id: idDe(deb), debut: deb, fin: deb + 30 * 60000, inscription: deb - 10 * 60000, cad: 1 });
  const passe = (jours, rang, joueurs, v, n, d) => { const deb = samedi - jours * J; return { id: idDe(deb), debut: deb, cad: 1, joueurs, rang, points: 2 * v + n, v, n, d }; };
  const miens = [passe(6, 2, 23, 4, 1, 1), passe(7, 5, 31, 3, 1, 2), passe(13, 1, 14, 5, 0, 0), passe(14, 17, 42, 2, 0, 4), passe(20, 9, 18, 2, 2, 2), passe(28, 123, 300, 1, 1, 5)];
  let cas = {};
  const vraiFetch = window.__mtVraiFetch || (window.__mtVraiFetch = window.fetch.bind(window));
  window.fetch = async (u, o) => {
    const s = String(u);
    const rep = (j, st) => new Response(JSON.stringify(j), { status: st || 200, headers: { "Content-Type": "application/json" } });
    if (s.includes("/api/partie/tournoi")) return rep(Object.assign({ actif: 1, h: cas.h ? Date.now() + cas.h : Date.now(), max: 300, seuils: { vainqueur: 4, podium: 6 }, prochain: prochain(cas.debut || samedi), ferme: null, arene: null }, cas.partie || {}));
    if (s.includes("/api/tournoi/liste")) return rep({ h: Date.now(), prochain: prochain(samedi), recents: [], miens: cas.miens || [], compteurs: cas.compteurs || { n: 0, podium: 0, v: 0 }, seuils: { vainqueur: 4, podium: 6, max: 300 } });
    if (s.includes("/api/tournoi/classement")) {
      /* Pseudos jusqu'a 20 signes (PSEUDO_MAX) ; ma ligne = ma ligne de la liste (meme table). */
      const noms = ["Lune88", "Anna", "Cavalier_noir", "Fou_de_la_reine_noir", "Pion_passé", "Rocade", "Zugzwang", "Elephant", "Tigre_vert_du_grand"];
      const m = miens[0];
      const liste = Array.from({ length: 23 }, (_, i) => ({ rang: i + 1, p: noms[i] || "Joueur_" + (i + 1), points: Math.max(0, 11 - i), v: Math.max(0, 5 - (i >> 1)), n: i & 1, d: i >> 1 }));
      liste[1] = { rang: m.rang, p: "Anna", points: m.points, v: m.v, n: m.n, d: m.d, moi: 1 };
      liste[0].points = 11; liste[2].points = 9;
      if (cas.longPseudo) liste[1].p = "Anna_la_grande_reine";
      return rep({ id: m.id, debut: m.debut, cad: 1, joueurs: m.joueurs, liste, moi: liste[1] });
    }
    return vraiFetch(u, o);
  };
  window.MTQ = async nom => {
    cas = {
      vide: {},
      plusieurs: { miens, compteurs: { n: 6, podium: 2, v: 1 } },
      avenir: { miens: miens.slice(0, 2), compteurs: { n: 2, podium: 1, v: 0 }, h: samedi - 2 * 3600e3 - H, partie: {} },
      encours: { miens: miens.slice(0, 2), compteurs: { n: 2, podium: 1, v: 0 }, h: samedi + 12 * 60000 - H, partie: { arene: { id: idDe(samedi), phase: "jeu", nb: 23, jeu: 9, inscrit: 1, parties: 3, arrete: 0 } } },
      prive: { miens: miens.slice(0, 2), compteurs: { n: 2, podium: 1, v: 0 }, partie: { ferme: "prive" } },
      classe: { partie: { ferme: "classe" } },
      classement: { miens, compteurs: { n: 6, podium: 2, v: 1 } },
      classementLong: { miens, compteurs: { n: 6, podium: 2, v: 1 }, longPseudo: 1 }
    }[nom] || {};
    cp = { pseudo: "Anna", cle: "anna", version: 1, dev: "x", n: 0, sync: 0 };
    bxEtat().c.tournois = 1;
    /* Pas de fenetre « Felicitations » pour le compte invente. */
    window.checkBadges = () => {}; window.bxVerifier = () => {}; const bv = document.getElementById("bravo"); if (bv) bv.hidden = true;
    if (typeof TN !== "undefined") TN.lu = 0;
    menuOuvrir();
    menuVue("tournois");
    await new Promise(r => setTimeout(r, 900));
    if (nom === "classement" || nom === "classementLong") { document.querySelector("#menuTournoisVue [data-mt='classement']").click(); await new Promise(r => setTimeout(r, 600)); }
    if (bv) bv.hidden = true;
    return document.getElementById("menuTournoisVue").innerText.slice(0, 200);
  };
})();
