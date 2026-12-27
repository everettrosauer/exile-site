/* Runs only inside a kept page, right after arena.js (sw.js puts it there): Exile without a connection.
   When the server can not be reached, the last answer this phone saw is better than an error, so today's games can be played on the subway.
   shell.js writes the answers down on every normal visit. Today's players are only used on their own day, so everybody still plays the same puzzle. */
(function(){
  "use strict"; if (!window.AR || !window.caches) return; const live = AR.api, soon = ms => new Promise((_, no) => setTimeout(() => no(new Error("No connection. Check your internet and try again.")), ms));
  AR.api = async (a, params, fresh) => {
    const q = new URLSearchParams(Object.assign({a}, params || {})).toString(); let had = null; try { const r = await (await caches.open("exile-said-1")).match("/app/said/" + q); had = r ? await r.json() : null; } catch (_) {}
    if (had && a === "pool" && had.day && had.day !== AR.day()) had = null;
    try { return await (had ? Promise.race([live(a, params, fresh), soon(4000)]) : live(a, params, fresh)); } catch (e) { if (had) return had; throw e; }
  };
})();
