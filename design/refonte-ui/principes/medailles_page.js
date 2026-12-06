/* P6, medailles composees : avant et apres (refonte UI, 2026-12-06).
   Maquette posee dans le Chrome du banc ; le site n'est pas touche. Les
   medailles sont rendues par la vraie fonction du site (bxMedaille), seul le
   symbole de l'« apres » est recompose ici, a la volee.

   Regle de composition proposee :
   - une medaille = un symbole seul, ou une piece et UN attribut ;
   - la piece (le plus grand dessin) dans une case fixe, un peu en bas a gauche ;
   - l'attribut (le reste) dans une case fixe en haut a droite, a taille fixe ;
   - entre les deux, un jour regulier (un trait creux autour de l'attribut) ;
   - tout reste dans le cercle grave interieur.
   Plus deux pistes pour « Premier point » (1-0) et deux pour « Sur le podium ». */
(function () { bxCharger().then(function () {
  const NS = "http://www.w3.org/2000/svg";
  /* Cases, en unites du symbole (le cercle interieur a un rayon de 29,7). */
  const PIECE = { cx: -4, cy: 5, w: 31, h: 34 }, ATTR = { cx: 12.5, cy: -12.5, w: 17, h: 17 };
  const EXEMPLES = [
    ["ch_menaces", "Signale par Alexandre"], ["theme_knight_fork_100", "Signale par Alexandre"],
    ["theme_quiet_move", "Signale par Alexandre"], ["ouv_gambit_dame", "Signale par Alexandre"],
    ["ch_regles", "Signale par Alexandre"], ["theme_double_attack", "Les dessins se touchent"],
    ["theme_winning_capture", "Sort du cercle"], ["theme_deflection", "Attribut minuscule"],
    ["solved_1000", "Attribut minuscule"], ["rating_1100", "Attribut minuscule"],
    ["ouv_italienne", "Sort du cercle"], ["ch_detourner", "Sort du cercle"],
    ["mk_promotion", "Sort du cercle"], ["ch_matsrares", "Sort du cercle"],
    ["tn_1", "Sort du cercle"], ["tn_vainqueur", "Etoile perdue"],
    ["ch_surcharge", "Les dessins se touchent"], ["boss_1", "Les dessins se touchent"],
    ["ouv_scandinave", "Les dessins se touchent"], ["ch_securite", "Sort du cercle"],
    ["ch_calculer", "Attribut minuscule"], ["ch_conclure", "Attribut minuscule"],
    ["chemin_fini", "Les dessins se touchent"], ["ch_histoire", "Attribut minuscule"]
  ];
  const zone = document.createElementNS(NS, "svg");
  zone.setAttribute("width", "0"); zone.setAttribute("height", "0");
  zone.style.cssText = "position:absolute;left:-999px;top:0";
  document.body.appendChild(zone);
  function boite(corps) {
    const g = document.createElementNS(NS, "g"); g.innerHTML = corps; zone.appendChild(g);
    const b = g.getBBox(); zone.removeChild(g); return b;
  }
  /* Les dessins de premier niveau du symbole (sous le groupe de calage). On
     descend tant qu'un groupe n'a qu'un enfant, en gardant ses transformations. */
  function dessins(sym) {
    const d = new DOMParser().parseFromString('<svg xmlns="' + NS + '">' + sym + "</svg>", "image/svg+xml").documentElement;
    let racine = d.querySelector("g[data-cale]") || d, enrobe = [];
    while (racine.children.length === 1 && racine.firstElementChild.tagName === "g" && racine.firstElementChild.children.length > 1 && !racine.firstElementChild.getAttribute("fill")) {
      racine = racine.firstElementChild; const t = racine.getAttribute("transform"); if (t) enrobe.push(t);
    }
    const ouvre = enrobe.map(t => '<g transform="' + t + '">').join(""), ferme = "</g>".repeat(enrobe.length);
    return [...racine.children].map(e => ouvre + e.outerHTML + ferme);
  }
  function caser(corps, c, b) {
    const k = Math.min(c.w / b.width, c.h / b.height);
    return { k, s: '<g transform="translate(' + c.cx + " " + c.cy + ") scale(" + k.toFixed(3) + ") translate(" + (-(b.x + b.width / 2)).toFixed(2) + " " + (-(b.y + b.height / 2)).toFixed(2) + ')">' + corps + "</g>" };
  }
  function jour(corps, k) {
    return '<g stroke="var(--oeil)" stroke-width="' + (3.2 / k).toFixed(2) + '" stroke-linejoin="round" paint-order="stroke">' + corps + "</g>";
  }
  function recomposer(sym) {
    const L = dessins(sym); if (L.length < 2) return sym;
    const B = L.map(boite), aires = B.map(b => b.width * b.height), p = aires.indexOf(Math.max(...aires));
    const piece = caser(L[p], PIECE, B[p]);
    const reste = L.filter((_, i) => i !== p).join(""), br = boite(reste);
    const attr = caser(reste, ATTR, br);
    return piece.s + jour(attr.s, attr.k);
  }
  /* Pieces prises dans les medailles existantes : le roi de « Londres 1851 »,
     le pion de « Coup tranquille ». */
  const plusGrand = id => { const L = dessins(bxMedailles[id][1]), B = L.map(boite), a = B.map(b => b.width * b.height), i = a.indexOf(Math.max(...a)); return [L[i], B[i]]; };
  const [roi, broi] = plusGrand("mp_50"), [pion, bpion] = plusGrand("theme_quiet_move");
  /* Roi qui tombe : pivote autour du coin bas droit de son socle, vers la droite. */
  const couche = (cx, cy, h, a) => { const w = h * broi.width / broi.height, r = caser(roi, { cx: -w / 2, cy: -h / 2, w: w, h: h }, broi); return '<g transform="translate(' + cx + " " + cy + ') rotate(' + a + ')">' + r.s + "</g>"; };
  const sol = (y, l) => '<rect x="' + (-l / 2) + '" y="' + y + '" width="' + l + '" height="3" rx="1.5" fill="currentColor"/>';
  const OPTIONS = {
    "1-0, piste A : le roi tombe": couche(5, 17, 32, 30) + sol(17, 46),
    "1-0, piste B : le pion reste debout": caser(pion, { cx: -11, cy: 2, w: 20, h: 30 }, bpion).s + jour(couche(8, 17, 22, 40), 1) + sol(17, 46),
    "Podium, piste A : trois pions, trois marches": (function () {
      const m = '<path fill="currentColor" d="M-26 22V6H-9V-2H9V11H26V22Z"/>';
      const p = (cx, cy, h) => jour(caser(pion, { cx, cy, w: h * .62, h }, bpion).s, 1);
      return m + p(-17.5, -4.5, 17) + p(0, -14, 20) + p(17.5, 1.5, 15);
    })(),
    "Podium, piste B : le podium seul, chiffres en creux": '<path fill="currentColor" d="M-27 23V5H-9V-6H9V11H27V23Z"/>' +
      '<g fill="var(--oeil)" font-family="Archivo, sans-serif" font-weight="800" text-anchor="middle"><text x="0" y="6" font-size="12">1</text><text x="-18" y="17" font-size="10">2</text><text x="18" y="20" font-size="9">3</text></g>' +
      caser(pion, { cx: 0, cy: -16, w: 11, h: 16 }, bpion).s
  };
  const rendre = (id, sym) => { const v = bxMedailles[id], av = v[1]; if (sym) v[1] = sym; const s = bxMedaille(id, true); v[1] = av; return s; };
  const nom = id => (bxTextes && bxTextes[id] ? bxTextes[id][0] : id);
  const css = "#__p6{position:relative;z-index:99999;background:var(--ink);color:var(--chalk);font-family:Archivo,sans-serif;padding:28px 32px 40px}" +
    "#__p6 h1{font-size:26px;margin:0 0 4px}#__p6 p.r{color:var(--sage);font-size:14px;margin:0 0 20px;max-width:900px}" +
    "#__p6 .g{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 18px}" +
    "#__p6 .c{background:var(--slate);border-radius:12px;padding:10px 12px}#__p6 .c b{display:block;font-size:14px}#__p6 .c i{display:block;font-size:12px;color:var(--sage);font-style:normal;margin-bottom:6px}" +
    "#__p6 .m{display:flex;gap:10px;align-items:center}#__p6 .m svg{width:96px;height:96px}#__p6 .m span{font-size:11px;color:var(--sage);writing-mode:vertical-rl;transform:rotate(180deg)}" +
    "#__p6 h2{font-size:20px;margin:28px 0 12px}#__p6 .o{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}#__p6 .o svg{width:120px;height:120px;display:block;margin:0 auto 6px}#__p6 .o div{background:var(--slate);border-radius:12px;padding:12px;text-align:center;font-size:13px}";
  let h = "<style>" + css + "</style><h1>Medailles composees : avant | apres</h1>" +
    '<p class="r">Regle proposee : la piece dans une case fixe, l\'attribut toujours en haut a droite, a la meme taille, separe par un jour regulier, tout dans le cercle interieur. Recomposition automatique, a retoucher a la main medaille par medaille.</p><div class="g">';
  for (const [id, motif] of EXEMPLES) {
    if (!bxMedailles[id]) continue;
    h += '<div class="c"><b>' + nom(id) + "</b><i>" + id + " | " + motif + '</i><div class="m"><span>avant</span>' + rendre(id) + "<span>apres</span>" + rendre(id, recomposer(bxMedailles[id][1])) + "</div></div>";
  }
  h += '</div><h2>« Premier point » (1-0) et « Sur le podium » : pistes</h2><div class="o">' +
    "<div>" + rendre("mp_victoire") + "Aujourd'hui : 1-0</div>";
  const ids = { "1-0": "mp_victoire", "Podium": "tn_podium" };
  for (const k in OPTIONS) {
    if (k.startsWith("Podium") && !h.includes("Aujourd'hui : podium")) h += "<div>" + rendre("tn_podium") + "Aujourd'hui : podium</div>";
    h += "<div>" + rendre(ids[k.split(",")[0]], OPTIONS[k]) + k + "</div>";
  }
  h += "</div>";
  const div = document.createElement("div"); div.id = "__p6"; div.innerHTML = h;
  document.body.innerHTML = ""; document.body.appendChild(div); document.body.appendChild(zone);
  window.scrollTo(0, 0);
}); })();
