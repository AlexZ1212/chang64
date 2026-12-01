window.__amis = [];
(function () {
  const vrai = window.fetch;
  const AMIS = /\/api\/compte\/amis(\?|$)/;
  window.fetch = function (u, o) {
    const s = String(u && u.url || u);
    if (/\/api\/compte\//.test(s)) {
      if (AMIS.test(s)) window.__amis.push(Math.round(performance.now()));
      const corps = AMIS.test(s) ? '{"amis":[{"p":"Lea","m":1}],"demandes":[],"envoyees":[]}' : "{}";
      return new Promise(r => setTimeout(() => r(new Response(corps, { status: 200, headers: { "content-type": "application/json" } })), 150));
    }
    return vrai.apply(this, arguments);
  };
})();
