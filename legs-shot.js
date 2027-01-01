/* Last Leg (/legs): a picture of a slip becomes legs. Loaded together with legs-read.js, only when `slip: true` stands in config.js.
     LSHOT.pieces(files) -> Promise<[{b64, w, h}]>   shrunk on this phone; a long screenshot comes in pieces from top to bottom; four at most
     LSHOT.ask(pieces)   -> Promise<the answer of the function `slip` (exile-server, functions/slip)>   the picture is read once and dropped, no amounts come back
     LSHOT.at(ui)        -> {start(hint), take(files)}   the first page of the pop out, for LREAD.open
   What the answer says is not trusted: every pick is one plain line that goes through LREAD.read like pasted words. */
(function(){
  "use strict"; if (window.LSHOT) return;
  const MOST = 4, LONG = 2000, TALL = 2.45, OVER = .08, ROOM = 5.6e6, say = (t, status) => Object.assign(new Error(t), {status:status || 422}), calm = () => !!(AR.CALM && AR.CALM.matches);
  const can = f => !!f && (/^image\//.test(f.type || "") || /\.(?:png|jpe?g|webp|heic|heif)$/i.test(f.name || ""));
  const open = f => new Promise((ok, no) => { const url = URL.createObjectURL(f), i = new Image(), away = () => URL.revokeObjectURL(url); i.onload = () => i.naturalWidth > 40 && i.naturalHeight > 40 ? ok({i, away}) : (away(), no(say("That picture is too small to read."))); i.onerror = () => { away(); no(say("That picture does not open here. Take a screenshot of your slip and try again.")); }; i.src = url; });
  /* where to cut: [top, height] of every piece. A normal screenshot stays whole, a long one is cut with a little overlap, so no leg is lost at an edge */
  const cuts = (w, h, room) => { const n = h / w <= TALL ? 1 : Math.max(1, Math.min(room, Math.ceil(h / w / 2))), H = h / (n - (n - 1) * OVER); return Array.from({length:n}, (_, i) => [Math.round(i * H * (1 - OVER)), Math.min(h, Math.round(H))]).map(([a, b]) => [Math.min(a, h - b), b]); };
  async function pieces(files){
    const list = [...files].filter(can).slice(0, MOST); if (!list.length) throw say("That is not a picture."); const out = [], shots = []; for (const f of list) shots.push(await open(f));
    const draw = q => { out.length = 0; shots.forEach(({i}, k) => { const w = i.naturalWidth, h = i.naturalHeight; cuts(w, h, Math.max(1, MOST - out.length - (shots.length - 1 - k))).forEach(([y, hh]) => { if (out.length >= MOST) return; const s = Math.min(1, LONG / Math.max(w, hh)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(hh * s)); const x = c.getContext("2d"); x.fillStyle = "#fbf6eb"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, y, w, hh, 0, 0, c.width, c.height); const u = c.toDataURL("image/jpeg", q); out.push({b64:u.slice(u.indexOf(",") + 1), w:c.width, h:c.height}); c.width = c.height = 1; }); }); return out.reduce((n, p) => n + p.b64.length, 0); };
    if (draw(.86) > ROOM && draw(.62) > ROOM) throw say("That picture is too big. Cut it to the legs and try again."); shots.forEach(s => s.away()); if (out.some(p => p.b64.length < 200)) throw say("That picture does not open here. Take a screenshot of your slip and try again."); return out;
  }
  const ask = list => Promise.race([EX.call("slip", {action:"read", images:list.map(p => p.b64)}, true), new Promise((_, no) => setTimeout(() => no(say("That took too long. Try it again, or copy the words.", 504)), 5e4))]);

  const UP = `<path d="M22 12h56a5 5 0 0 1 5 5v60a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5Z" fill="#fbf6eb"/><path d="M24 19h52v56H24Z" fill="#e3ddcf"/><path d="M34 30h32M34 40h22" stroke="#0b1d15" stroke-width="5" stroke-linecap="round"/><g class="lrd-up"><path d="M50 38 74 62H61v25H39V62H26Z" transform="translate(-1.300 -1.600)" fill="#a5cdb5"/><path d="M50 38 74 62H61v25H39V62H26Z" transform="translate(1.900 2.300)" fill="#1f4535"/><path d="M50 38 74 62H61v25H39V62H26Z" fill="#43775f"/></g>`;
  const CSS = `.lrd-up{transform-box:fill-box;transform-origin:50% 100%;animation:lrd-up 1.600s cubic-bezier(.3,1.400,.5,1) infinite}@keyframes lrd-up{0%,100%{transform:translateY(7px)}45%,65%{transform:translateY(-5px)}}
.lrd-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px}.lrd-duo .btn{padding-inline:8px;white-space:nowrap}
.lrd.is-over{outline:4px dashed #c4ab80;outline-offset:8px;border-radius:14px}
.lrd-scan{position:relative;width:min(100%,250px);margin:4px auto 0;border-radius:16px;background:#15231d;box-shadow:0 0 0 4px #efe9df,0 18px 34px -8px rgba(1,4,2,0.45)}
.lrd-scan__in{position:relative;display:block;height:min(46vh,330px);overflow:hidden;border-radius:14px}.lrd-scan__in img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 30%;opacity:.86}
.lrd-beam{position:absolute;left:0;right:0;top:0;height:34%;background:linear-gradient(180deg,rgba(161,216,180,0),rgba(161,216,180,0.42));border-bottom:4px solid #a1d8b4;will-change:transform;animation:lrd-beam 1.900s cubic-bezier(.45,.05,.55,.95) infinite alternate}@keyframes lrd-beam{from{transform:translateY(-92%)}to{transform:translateY(194%)}}
.lrd-scan .lrd-who{position:absolute;right:-34px;bottom:-22px;width:104px;height:104px}.lrd-who svg{display:block;width:100%;height:100%}
.lrd-n{position:absolute;left:-10px;top:-12px;padding:6px 11px 7px;border-radius:10px;background:#c4ab80;color:#172920;font:700 1rem/1 var(--disp);text-transform:none}
.lrd-say{margin:34px 0 22px;text-align:center;font:700 1.450rem/1.050 var(--disp);text-transform:none;color:#f2ece2;min-height:1.100em}
.lrd-from{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 12px;padding:11px 15px 12px;border-radius:13px;background:#efe9df;color:#172920}.lrd-from b{display:block;font:700 1.200rem/1.050 var(--disp);text-transform:none}.lrd-from small{display:block;margin-top:2px;font-size:.9rem;font-weight:600;color:#9ba28b}
.lrd-from i{flex:none;padding:7px 11px 8px;border:3px solid #648b73;border-radius:8px;color:#4f6f5b;font:700 1.050rem/1 var(--disp);text-transform:none;transform:rotate(-5deg)}
@media (max-width:340px){.lrd-duo{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){.lrd-up,.lrd-beam{animation:none}.lrd-beam{transform:translateY(60%)}}`;

  function at(ui){
    const {el} = EX, {h, btn, btnIco} = AR, {box} = ui; if (!document.getElementById("lrd-css")){ const s = document.createElement("style"); s.id = "lrd-css"; s.textContent = CSS; document.head.append(s); }
    const file = document.createElement("input"); file.type = "file"; file.accept = "image/*"; file.multiple = true; file.hidden = true; file.addEventListener("change", () => { const f = [...file.files]; file.value = ""; if (f.length) take(f); });
    const here = () => !!box.closest("dialog[open]"), pics = d => [...((d && d.files) || [])].filter(can), away = () => box.classList.remove("is-over");
    box.addEventListener("dragover", e => { if (d_(e)) { e.preventDefault(); box.classList.add("is-over"); } }); box.addEventListener("dragleave", e => { if (!box.contains(e.relatedTarget)) away(); }); box.addEventListener("drop", e => { away(); const f = pics(e.dataTransfer); if (f.length){ e.preventDefault(); take(f); } });
    function d_(e){ return e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files"); }
    const pasted = e => { if (!here()) return document.removeEventListener("paste", pasted); const f = pics(e.clipboardData); if (f.length){ e.preventDefault(); take(f); } else if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName || "")){ const t = e.clipboardData && e.clipboardData.getData("text") || ""; if (t.trim().length > 6){ e.preventDefault(); ui.look(t); } } }; document.addEventListener("paste", pasted);
    /* the clipboard can hold the picture (a screenshot that was copied) or the words */
    const clip = async () => { try { if (navigator.clipboard.read){ const l = await navigator.clipboard.read(); for (const c of l){ const k = c.types.find(t => /^image\//.test(t)); if (k) return {file:await c.getType(k)}; } for (const c of l) if (c.types.includes("text/plain")) return {text:await (await c.getType("text/plain")).text()}; return {text:""}; } return {text:await navigator.clipboard.readText()}; } catch (_) { return null; } };
    let turn = 0;
    function start(hint){
      turn++; ui.title("Your slip"); const go = btnIco("cam", "Upload a screenshot", "btn btn--wide btn--loud is-go lrd-pic", () => file.click()), said = hint ? el("p", "lrd-hint", hint) : null;
      const words = btnIco("copy", "Paste", "btn btn--ghost", async () => { const c = await clip(); if (c && c.file) return take([c.file]); if (c && c.text.trim()) return ui.look(c.text); ui.words(c === null, c === null ? "Your browser wants you to do it: hold the box and tap Paste." : "Nothing copied yet. Copy the words off your slip first."); }), type = btnIco("pen", "Type it in", "btn btn--ghost", () => ui.words(true, ""));
      box.replaceChildren(...[h("ol", "lrd-s", ui.step("shot", "Screenshot", "your slip"), ui.step(UP, "Upload it", "the whole slip"), ui.step("pier", "Done", "all legs are in")), said, go, h("div", "lrd-duo", words, type), el("p", "lrd-fine", (ui.wide ? "Or drop it in here, or press " + (/^Mac/.test(navigator.platform || "") ? "Cmd" : "Ctrl") + " V. " : "") + "DraftKings, FanDuel, BetMGM, PrizePicks and most others. An AI reads the picture once, nobody keeps it."), file].filter(Boolean));
    }
    async function take(files){
      const my = ++turn, on = () => my === turn && here(), list = files.filter(can); if (!list.length) return start("That is not a picture."); ui.title("Reading your slip");
      const url = URL.createObjectURL(list[0]), img = new Image(); img.alt = ""; img.src = url; img.onload = img.onerror = () => setTimeout(() => URL.revokeObjectURL(url), 4e3); const who = h("span", "lrd-who", STK.penny("smug", true)), p = el("div", "lrd-say", "One moment"); p.setAttribute("role", "status");
      box.replaceChildren(h("div", "lrd-scan", h("span", "lrd-scan__in", img, el("i", "lrd-beam")), list.length > 1 ? el("span", "lrd-n", Math.min(MOST, list.length) + " pictures") : null, who), p); const said = [["Finding your legs", 1300], ["Looking up the games", 4600], ["Long slip. Almost there", 10000]].map(([t, ms]) => setTimeout(() => { if (on()) p.textContent = t; }, ms)), end = () => said.forEach(clearTimeout);
      let a = null, r = null; try { a = await ask(await pieces(list)); if (!on()) return end(); r = await ui.facts(a); } catch (e) { end(); if (!on()) return; AR.snd("aww"); const t = e && e.message || "That did not work. Try it again."; return e && e.status === 422 ? start(t) : ui.words(false, t); }
      end(); if (!on()) return; if (a.over){ AR.snd("aww"); return start("That slip is over already. Upload one that still runs."); }
      if (!r.legs.length){ AR.snd("aww"); return start(r.no.length && r.no.every(x => x.k === "sport") ? "Only NBA and NFL fit on the pier for now." : r.no.length ? r.no[0].src + ": " + r.no[0].why : "No legs in there. Upload the page with your picks."); }
      if (a.app || a.x > 1) r.top = h("div", "lrd-from", h("span", null, el("b", null, (a.app || "Your") + " slip"), el("small", null, a.x > 1 ? "Pays " + LGS.odds(a.x) : AR.plural(r.legs.length, "leg", "legs"))), a.placed ? el("i", null, "Placed") : null); r.real = a.placed === true; ui.show(r);
    }
    return {start, take};
  }
  window.LSHOT = {pieces, cuts, ask, at, can};
})();
