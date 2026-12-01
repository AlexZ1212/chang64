/* Mesure de « Mes tournois » a 360 px (2026-12-01), a lancer dans un vrai
   navigateur apres maquette.js, sur la page d'une langue : pour chaque cas,
   rien ne sort de l'ecran ni de son bloc, aucun texte n'est coupe, aucune
   ligne ne commence par « : ; ! ? ». Rend la liste des defauts (vide = bon).
   Outil de mesure, pas un test : jsdom ne calcule pas les largeurs. */
window.MTMESURE = async () => {
  const defauts = [];
  const debutDeLigne = el => {
    const mauvais = [], marche = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = marche.nextNode(); n; n = marche.nextNode()) {
      const s = n.textContent;
      for (let i = 1; i < s.length; i++) {
        if (!/[:;!?»]/.test(s[i]) || !/\s/.test(s[i - 1])) continue;
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const a = r.getBoundingClientRect(); r.setStart(n, Math.max(0, i - 2)); r.setEnd(n, Math.max(1, i - 1));
        const b = r.getBoundingClientRect();
        if (a.width && b.width && a.top > b.top + 4) mauvais.push(s.slice(Math.max(0, i - 12), i + 1));
      }
    }
    return mauvais;
  };
  for (const cas of ["vide", "plusieurs", "avenir", "encours", "prive", "classe", "classement", "classementLong"]) {
    await MTQ(cas);
    await new Promise(r => setTimeout(r, 450));   /* le tiroir finit de glisser */
    const v = document.getElementById("menuTournoisVue"), cadre = v.getBoundingClientRect(), large = document.documentElement.clientWidth;
    for (const el of [document.getElementById("menuTitre"), document.getElementById("menuTournoisLigne"), ...v.querySelectorAll("*")]) {
      if (!el || getComputedStyle(el).display === "none") continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      const nom = cas + " : " + el.tagName + " " + (el.textContent || "").trim().slice(0, 30);
      if (r.right > large + 0.5) defauts.push(nom + " sort de l'ecran");
      if (v.contains(el) && r.right > cadre.right + 0.5) defauts.push(nom + " sort de son bloc");
      const defile = /auto|scroll/.test(getComputedStyle(el).overflowX);
      if (!defile && el.scrollWidth > el.clientWidth + 1 && el.children.length === 0 && getComputedStyle(el).textOverflow !== "ellipsis") defauts.push(nom + " texte coupe");
    }
    for (const x of debutDeLigne(v)) defauts.push(cas + " : ponctuation en debut de ligne : " + x);
  }
  return defauts;
};
