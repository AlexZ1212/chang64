/* Une horloge simulee pour une fenetre jsdom (2026-11-29, lot 5A). Outil
   partage, pas une suite : il vit dans tests/outils/, que run_tests.js ne
   parcourt pas.

   horloge(w), appele dans beforeParse, remplace setTimeout, setInterval,
   requestAnimationFrame, Date et performance.now de la page. Rien ne
   s'ecoule tout seul : avancer(ms) fait passer le temps et lance, dans
   l'ordre, chaque minuteur arrive a echeance, en laissant les promesses de
   la page se resoudre entre deux. Une demi-heure passe ainsi en quelques
   secondes, et un rythme de 30 s ou de 2 min se verifie a la seconde pres. */
function horloge(w, depart) {
  let now = depart || Date.UTC(2026, 10, 30, 9, 0, 0), seq = 0;
  const file = new Map(), Vraie = w.Date;
  class FausseDate extends Vraie { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  w.Date = FausseDate;
  try { Object.defineProperty(w.performance, "now", { value: () => now % 1e9, configurable: true }); } catch (e) {}
  w.setTimeout = (f, ms, ...a) => { const id = ++seq; file.set(id, { t: now + Math.max(0, +ms || 0), f, a }); return id; };
  w.setInterval = (f, ms, ...a) => { const id = ++seq, p = Math.max(1, +ms || 0); file.set(id, { t: now + p, f, a, p }); return id; };
  w.clearTimeout = w.clearInterval = id => { file.delete(id); };
  w.requestAnimationFrame = f => w.setTimeout(() => f(now % 1e9), 16);
  w.cancelAnimationFrame = id => file.delete(id);
  const vider = () => new Promise(r => setImmediate(r));
  async function avancer(ms) {
    const fin = now + ms;
    for (;;) {
      let pris = null;
      for (const [id, x] of file) if (x.t <= fin && (!pris || x.t < pris[1].t)) pris = [id, x];
      if (!pris) break;
      const [id, x] = pris;
      now = Math.max(now, x.t);
      if (x.p) x.t += x.p; else file.delete(id);
      try { if (typeof x.f === "function") x.f(...x.a); } catch (e) {}
      await vider(); await vider();
    }
    now = fin; await vider();
  }
  return { avancer, maintenant: () => now };
}
module.exports = { horloge };
