/* Refonte UI, lot 8 « pictos » (2026-12-07) : l'inventaire des pictos dessines
   dans une boite Phosphor (viewBox 0 0 256 256), dans les sources du site.

     node design/refonte-ui/lots/8-pictos/inventaire.js [--json=inventaire.json]

   Pour chaque dessin (le « d » de son trace) : ou il est ecrit (fichier,
   ligne), a quoi il sert (le libelle, l'identifiant ou la cle la plus proche),
   et s'il est plein ou au trait. Un dessin plein de Phosphor couvre une grande
   part de sa boite ; un dessin au trait (« regular ») est fait de traits de
   16 : on le reconnait a l'encre mesuree (voir encre.js, dans le navigateur),
   ici on ne fait que compter et regrouper.
   Sortie : les dessins ecrits plusieurs fois, avec leurs emplois. */
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..", "..", "..", "src");
const SORTIE = (process.argv.find(a => a.startsWith("--json=")) || "").slice(7);
/* Les fichiers du site : la page et les programmes (pas les outils, ni les tests). */
const HORS = /^(mesure_|uitest|sitetest|i18ntest|banniertest|audit_|run_tests|build_site|.*_build\.js$|serveur_local|controle_|coach_controle|verif_|mine_|gen_|merge_|purge_|reclass_|fix_|filtre_|boucle_|preparer_|decouper_|resultats_|releve_|repare_|position_minage|difficult|menaces_|compare_coup|bluesky|indexnow|og_render|guet)/;
const fichiers = ["template.html", ...fs.readdirSync(SRC).filter(f => /\.js$/.test(f) && !HORS.test(f))];
const emplois = {};
for (const f of fichiers) {
  const lignes = fs.readFileSync(path.join(SRC, f), "utf8").split(/\r?\n/);
  lignes.forEach((l, i) => {
    /* Un trace Phosphor : commence par M, long, sans espace (Phosphor ecrit ses traces serres). */
    for (const m of l.matchAll(/(["'`])(M[0-9.,\-a-zA-Z ]{90,})\1/g)) {
      const d = m[2]; if (/[^MmLlHhVvCcSsQqTtAaZz0-9., -]/.test(d)) continue;
      const avant = l.slice(Math.max(0, m.index - 260), m.index), apres = l.slice(m.index + m[0].length, m.index + m[0].length + 200);
      const cle = (/([A-Za-z_$][\w$]*)\s*[:=]\s*$/.exec(avant) || [])[1];
      const libelle = (/data-t="([^"]+)"/.exec(apres) || [])[1];
      const ident = ([...avant.matchAll(/(?:id|data-[a-z-]+)="([^"]*)"/g)].pop() || [])[0];
      const boite = ([...avant.matchAll(/viewBox="([^"]+)"/g)].pop() || [])[1];
      (emplois[d] = emplois[d] || []).push({ f, ligne: i + 1, cle: cle || null, libelle: libelle || null, ident: ident || null, boite: boite || null });
    }
  });
}
const tous = Object.entries(emplois).map(([d, e]) => ({ d, e }));
const doubles = tous.filter(x => x.e.length > 1);
console.log(fichiers.length + " fichiers, " + tous.length + " dessins differents, " + tous.reduce((s, x) => s + x.e.length, 0) + " emplois, " + doubles.length + " dessins ecrits plusieurs fois\n");
for (const x of doubles.sort((a, b) => b.e.length - a.e.length)) {
  console.log(x.e.length + " fois | " + x.d.slice(0, 40) + "…");
  for (const e of x.e) console.log("     " + e.f + ":" + e.ligne + " | " + (e.libelle || e.cle || e.ident || "?"));
}
if (SORTIE) fs.writeFileSync(SORTIE, JSON.stringify(tous, null, 1) + "\n");
