/* Refonte UI, lot 2 « picto des duels » (2026-12-06) : tous les endroits ou le
   site montre le picto des duels, captures par le banc.

   cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/2-picto-duels/scenes.js
        --largeurs=360,1280 --langues=fr --sortie=../design/refonte-ui/captures/lot2-duels-avant

   Chaque scene pose l'element a 250 points du haut (la planche recadre la) et
   laisse ses mesures dans window.__releveScene (lues par releve.js). */
const R = `const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};`;
const poser = (q, haut) => `const E=typeof ${q}==="string"?document.querySelector(${q}):${q};if(!E)throw new Error("absent");document.body.style.paddingBottom="800px";
  const D=(function(e){for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+4)return p;}return null;})(E);
  const dy=E.getBoundingClientRect().top-${haut || 250};if(D)D.scrollTop+=dy;else window.scrollTo(0,window.scrollY+dy);`;
/* Menu : chaque ligne visible, la place de son picto et le debut de son texte. */
const menu = `(function(){${R}${poser(`document.querySelector("[data-vue-defis-membres]")`)}
  window.__releveScene={lignes:[...document.querySelectorAll(".tiroir-lien")].filter(b=>b.getBoundingClientRect().height>0).map(b=>{const g=b.querySelector("svg.tiroir-ico"),t=b.querySelector("span");
    const dessin=g&&g.getBBox?(function(){try{const bb=g.getBBox(),k=g.getBoundingClientRect().width/g.viewBox.baseVal.width;return [Math.round(bb.width*k*10)/10,Math.round(bb.height*k*10)/10];}catch(e){return null;}})():null;
    return {nom:(t?t.textContent:"").trim().slice(0,26),picto:R(g),dessin:dessin,texte:t?Math.round(t.getBoundingClientRect().left*10)/10:null,haut:Math.round(b.getBoundingClientRect().height*10)/10,oeil:g?getComputedStyle(g).getPropertyValue("--oeil").trim():""};})};})()`;
/* Cartes de Resoudre : le carre et le dessin de chaque carte. */
const carte = `(function(){${R}${poser(`"#cardSolveDuel"`, 200)}
  window.__releveScene={cartes:[...document.querySelectorAll("#pane-puzzles .solveCard, #pane-train .solveCard, .solveCard")].filter(b=>b.getBoundingClientRect().height>0).map(b=>{const p=b.querySelector(".picto"),g=p&&p.querySelector("svg");
    return {nom:(b.querySelector("b")||b).textContent.trim().slice(0,26),carre:R(p),svg:R(g),dessin:g?(function(){try{const bb=g.getBBox(),k=g.getBoundingClientRect().width/g.viewBox.baseVal.width;return [Math.round(bb.width*k*10)/10,Math.round(bb.height*k*10)/10];}catch(e){return null;}})():null};})};})()`;
/* Medaille « Touche ! » : dans la fenetre de duel, puis dans la liste. */
const fenetre = `(function(){${R}duelOuvrir(duelTete(t("You win the duel!")==="You win the duel!"?"Touché !":t("You win the duel!"),"4 | 3"));const m=document.querySelector("#duel .popin-medaille");${poser("m", 200)}
  window.__releveScene={medaille:R(m),svg:R(m.querySelector("svg"))};})()`;
const liste = gagne => `(function(){${R}prog.badges=prog.badges.filter(x=>x!=="duel_gagne");${gagne ? `prog.badges.push("duel_gagne");` : ""}menuOuvrir();menuVue("badges");
  setTimeout(function(){const m=[...document.querySelectorAll('.bx-carte[data-bx="duel_gagne"]')].find(e=>e.getBoundingClientRect().height>0);
    if(!m){window.__releveScene={erreur:"medaille introuvable"};return;}${poser("m", 250)}
    window.__releveScene={case:R(m),svg:R(m.querySelector("svg")),gagnee:m.classList.contains("unlocked")};},900);})()`;

module.exports = (S) => ({
  duels: {
    titre: "Le picto des duels, partout",
    scenes: [
      ["1-menu", "Menu, ligne Duels entre membres", "membre", [S.clic("#btnMenu"), [menu, 500]]],
      ["2-carte", "Resoudre, carte Duel d'exercices", "habitue", [S.clic("#tab-puzzles"), [carte, 500]]],
      ["3-fenetre", "Fenetre de duel, medaille en tete", "habitue", [[fenetre, 700]]],
      ["4-liste-gagnee", "Liste des medailles, Touche gagnee", "membre", [[liste(true), 1800]]],
      ["5-liste-a-gagner", "Liste des medailles, Touche a gagner", "membre", [[liste(false), 1800]]]
    ]
  }
});

/* Variante montree au QCM : le picto du menu tenu dans la colonne de 20 points
   (les cavaliers y font 10 points de haut). Rien ne change dans le site. */
const etroit = `(function(){const g=document.querySelector("[data-vue-defis-membres] svg.tiroir-ico");g.setAttribute("viewBox","-24 -24 48 48");g.style.width="20px";g.style.marginInline="0";})()`;
const base = module.exports;
module.exports = (S) => { const r = base(S); r.duels.scenes.push(["1b-menu-etroit", "Menu, picto tenu dans la colonne", "membre", [S.clic("#btnMenu"), [etroit, 200], [menu, 500]]]); return r; };
