/* Refonte UI, lot 3 « medailles » : les deux planches des cas a trancher.

     node planche_cas.js

   Planche 16 : les cinq medailles dont le dessin est plus large que haut,
   avec la regle telle quelle (A) et avec une case elargie (B).
   Planche 17 : les cartes et les tuiles dont le picto reprend une medaille a
   petit dessin, et les trois pictos faits main de la meme famille. */
const fs = require("fs"), path = require("path");
const { planche, RACINE } = require("../../passe2/outils/planche.js");
const { medaille } = require("../../passe2/outils/medaille.js");
const D = require(path.join(RACINE, "design", "badges", "diagonale.js"));
const { pictos, AVANT, APRES, SOURCE_AVANT } = require("./pictos_mesure.js");
const MAIN = require("./pictos_main.js");
const SORTIE = path.join(__dirname, "planches");
const CAT = require(path.join(RACINE, "src", "badges-catalogue.js")), nom = {}; for (const b of CAT) nom[b[0]] = b[3].replace(/\u00ad/g, "");
const v = x => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
const STYLE = `
.ligne{display:grid;grid-template-columns:150px repeat(3,250px);gap:0 18px;align-items:center;padding:14px 0;border-top:1px solid rgba(234,236,234,.12)}
.ligne.tete{border-top:0;padding:0 0 4px;align-items:end}
.ligne.tete b{font:600 16px/1.25 Archivo;display:block}
.ligne.tete span{color:#96A5A5;font-size:13px;line-height:1.35;display:block;margin-top:3px}
.ligne.tete i{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:6px;background:#DDAE95;color:#1c130e;font:600 16px Archivo;font-style:normal;margin-bottom:6px}
.ligne.tete i.gris{background:#212A2B;color:#96A5A5;border:1px solid rgba(234,236,234,.12)}
.ligne>b{font:500 15px/1.25 Archivo}
.ligne>b small{display:block;font:400 12px Archivo;color:#96A5A5;margin-top:3px}
.cas{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.cas .m{display:flex;gap:8px;align-items:flex-end}
.cas small{font:400 12px Archivo;color:#96A5A5}
.cas small em{font-style:normal;color:#DDAE95}
h2{font:600 22px/1.2 'Source Serif 4',Georgia,serif;margin:30px 0 4px}
h2 small{font:400 14px Archivo;color:#96A5A5;margin-left:8px}
.cartes{display:grid;grid-template-columns:repeat(5,1fr);gap:20px 14px;margin:12px 0 8px}
.carte{display:flex;flex-direction:column;gap:7px;align-items:center}
.carte .deux{display:flex;gap:8px;align-items:center;color:#96A5A5}
.carre{width:84px;height:84px;border-radius:14px;display:grid;place-items:center;background:#211f1d;border:1px solid rgba(221,174,149,.26);color:#DDAE95;--oeil:#211f1d}
.carre svg{width:60px;height:60px;display:block}
.carte b{font:500 13px/1.25 Archivo;text-align:center;max-width:190px}
.carte b i{font-style:normal;color:#96A5A5;margin-right:5px;font-family:'JetBrains Mono',monospace;font-size:11.5px}
.carte small{font:400 11.5px Archivo;color:#96A5A5;text-align:center}
.carte small em{font-style:normal;color:#DDAE95}
`;
/* Jamais « : ; ! ? » ni un guillemet seul en debut de ligne : espaces insecables dans le texte des planches. */
const ins = h => h.replace(/>([^<]+)</g, (x, t) => ">" + t.replace(/« /g, "« ").replace(/ »/g, " »").replace(/ ([:;!?›|])/g, " $1") + "<");
const carre = s => `<div class="carre"><svg viewBox="-24 -24 48 48">${s}</svg></div>`;
(async () => {
  /* ---------- Planche 16 : les dessins larges ---------- */
  const MES = JSON.parse(fs.readFileSync(path.join(__dirname, "mesures.json"), "utf8"));
  const larges = Object.keys(MES).filter(id => MES[id].avant.sujet.w / MES[id].avant.sujet.h > 1.1).sort((a, b) => MES[b].avant.sujet.w / MES[b].avant.sujet.h - MES[a].avant.sujet.w / MES[a].avant.sujet.h);
  const L = {}, ML = {}, A = {}, MA = {};
  for (const id of larges) { const r = await D.composer(AVANT[id][1]); L[id] = r.s; ML[id] = { vide: r.vide, sujet: r.sujet, accent: r.accent, rayon: r.rayon, tours: r.tours }; const a = await D.composer(AVANT[id][1], { large: false }); A[id] = a.s; MA[id] = { vide: a.vide, sujet: a.sujet }; }
  const cas = (metal, s, m) => `<div class="cas"><div class="m">${medaille(metal, s, { taille: 132 })}${medaille(metal, s, { taille: 54 })}${medaille("ombre", s, { taille: 54 })}</div><small>dessin ${v(m.sujet.w)} sur ${v(m.sujet.h)} | vide <em>${m.vide < .05 ? "aucun" : v(m.vide)}</em></small></div>`;
  let corps = `<div class="ligne tete"><span></span><div><i class="gris">=</i><b>Aujourd'hui</b></div><div><i>A</i><b>La même case pour tous</b><span>Le dessin tient dans la case d'une pièce : 27 de large. Il rapetisse beaucoup.</span></div><div><i>B</i><b>Une case plus large</b><span>Un dessin plus large que haut a droit à 33 de large : il passe sous le petit dessin.</span></div></div>`;
  let n = 0;
  for (const id of larges) corps += `<div class="ligne"><b>${++n}. ${nom[id]}</b>${cas(AVANT[id][0], AVANT[id][1], MES[id].avant)}${cas(AVANT[id][0], A[id], MA[id])}${cas(AVANT[id][0], L[id], ML[id])}</div>`;
  corps += `<p class="note">Sur les 114 médailles, ces cinq-là seulement ont un dessin plus large que haut (les autres sont plus hauts que larges, ou carrés). Dans les deux cas le petit dessin garde sa place et sa taille, et le vide reste au-dessus de 2,6. À côté de chaque grande médaille : sa taille dans la liste, gagnée puis à gagner.</p>`;
  await planche("16-medailles-les-dessins-larges", "Cinq médailles au dessin large : deux façons de faire", "La règle range la pièce dans une case étroite, faite pour une pièce d'échecs. Une coupe, un éléphant, un mouton ou un livre y deviennent petits. <b>Question 1.</b> Réponse d'Alexandre : B.", ins(corps), SORTIE, STYLE);

  /* ---------- Planche 17 : les cartes ---------- */
  const Pa = pictos(AVANT, SOURCE_AVANT), Pp = pictos(APRES);
  const videMain = async s => { const p = MAIN.separer(s), a = await D.encre(s.slice(0, s.indexOf(">") + 1) + p.piece + "</g>"), b = await D.encre(s.replace(p.piece, "")); return D.ecart(a.m, b.m); };
  const boite = async s => { const e = await D.encre(s); return v(e.w) + " sur " + v(e.h); };
  const deborde = async s => { const e = await D.encre(s); return Math.max(-e.x0, e.x1, -e.y0, e.y1) > 24.01; };
  const C = [["finales", "Explorer, carte « Finales »"], ["motif", "Résoudre, carte « Travailler un motif »"], ["ana_err_partie", "Analyser, carte « Erreurs en partie »"],
    ["motif_winning_capture", "Motif « Prise gagnante »"], ["motif_knight_fork", "Motif « Fourchette de cavalier »"], ["motif_pin", "Motif « Clouage »"], ["motif_deflection", "Motif « Déviation »"], ["motif_double_attack", "Motif « Attaque double »"], ["motif_quiet_move", "Motif « Coup silencieux »"], ["motif_back_rank_mate", "Motif « Mat du couloir »"], ["motif_mate_in_one", "Motif « Mat en un coup »"], ["motif_mate_in_two", "Motif « Mat en deux coups »"], ["motif_mate_in_three", "Motif « Mat en trois coups »"]];
  let k = 0, c17 = `<h2>Les cartes qui reprennent une médaille <small>elles changent avec elle, c'est le même dessin</small></h2><div class="cartes">`;
  for (const [id, lib] of C) c17 += `<div class="carte"><div class="deux">${carre(Pa[id])}›${carre(Pp[id])}</div><b><i>${++k}</i>${lib}</b><small>${await boite(Pa[id])}${await deborde(Pa[id]) ? ", rogné" : ""} › <em>${await boite(Pp[id])}</em></small></div>`;
  c17 += `</div><p class="note">Sous chaque carte : la taille du dessin dans sa boîte de 48, avant › après. Aujourd'hui quatre de ces dessins dépassent de leur boîte et sont rognés au bord (n° ${(await Promise.all(C.map(async ([id], i) => (await deborde(Pa[id])) ? i + 1 : 0))).filter(Boolean).join(", ")}). Après, tous tiennent dedans, centrés, à des tailles voisines (42 à 44 de large).</p>`;
  const N3 = { ordinateur: "Jouer, carte « Contre l'ordinateur »", enligne: "Jouer, carte « En ligne »", pieges: "Explorer, carte « Pièges d'ouverture »" };
  c17 += `<h2>Trois cartes dessinées à part, de la même famille <small>une pièce et un petit dessin</small></h2><div class="cartes">`;
  for (const id of MAIN.NOMS) {
    c17 += `<div class="carte"><div class="deux">${carre(Pa[id])}›${carre(Pp[id])}</div><b><i>${++k}</i>${N3[id]}</b><small>vide ${v(await videMain(Pa[id]))} › <em>${v(await videMain(Pp[id]))}</em></small></div>`;
  }
  c17 += `</div><p class="note">Ces trois dessins ne viennent pas d'une médaille, mais ils suivent la même idée. <b style="color:#EAECEA;font-weight:500">Question 2</b> : leur appliquer la même règle (comme ci-dessus, à droite de chaque flèche), ou les laisser tels quels. Réponse d'Alexandre : la même règle. Sur la carte « Contre l'ordinateur », la puce est aujourd'hui à 1,8 du cavalier, sous les 2,6 de la règle.</p>`;
  await planche("17-medailles-les-cartes", "Les cartes qui portent ces dessins", "Une carte reprend toujours le dessin d'une médaille tel quel. Voici toutes celles que le lot touche, à leur taille dans le site agrandie une fois et demie.", ins(c17), SORTIE, STYLE);
})();
