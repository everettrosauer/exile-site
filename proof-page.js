/* The page /proof: who lost, what they have to do, and the picture (proof.js). A link for the loser carries both behind the #, that part never reaches a server:  /proof#n=Theo~does the dishes */
(function(){
  "use strict"; const {$, el} = EX, {h, btn, ico, store} = AR, B = TNB, KEY = "proof";
  const from = () => { const m = /[#&]n=([^&]*)/.exec(location.hash); if (!m) return null; let a = []; try { a = decodeURIComponent(m[1].replace(/\+/g, " ")).split("~"); } catch (_) {} const n = B.clean(a[0], 14), s = B.clean(a[1], 34); return n || s ? {name:n, sign:s, sent:true} : null; };
  const kept = store.get(KEY) || {}, got = from(), S = got || {name:B.clean(kept.name, 14), sign:B.clean(kept.sign, 34)}, name = $("p-name"), sign = $("p-sign"), dice = $("p-dice"); let at = Math.max(0, B.SIGNS.indexOf(S.sign));
  const words = () => S.sign || B.SIGNS[0], ui = PROOF.ui({name:S.name, sign:words(), text:() => PROOF.say(S.name, words()) + ". Here is the proof."}); name.value = S.name || ""; sign.value = S.sign || ""; $("p-pic").replaceChildren(ui); dice.append(ico("dice"));
  const link = () => location.origin + "/proof#n=" + encodeURIComponent((S.name || "") + "~" + words());
  function side(){
    const who = S.name || "Whoever lost"; $("p-side").replaceChildren(h("div", "pan", h("div", "prp__two", h("div", null, el("h2", null, S.name ? S.name + " owes you" : "Somebody owes you"), el("p", "sub", "Send the link. " + (S.name || "The loser") + " opens it, takes a photo or films it, and the chat gets the proof.")), AR.guy({id:S.name || "theo", name:S.name || "Theo"}, "panic")), AR.shareBtn("Send " + (S.name || "the loser") + " the link", "btn btn--ghost btn--wide", {get url(){ return link(); }, text:() => PROOF.say(who, words()) + ". No excuses, prove it."})));
  }
  const put = () => { S.name = B.clean(name.value, 14); S.sign = B.clean(sign.value, 34); store.set(KEY, {name:S.name, sign:S.sign}); ui.set({name:S.name, sign:words(), guy:null}); clearTimeout(put.t); put.t = setTimeout(side, 300); };
  name.addEventListener("input", put); sign.addEventListener("input", put); $("p-form").addEventListener("submit", e => { e.preventDefault(); document.activeElement.blur(); });
  dice.addEventListener("click", () => { at = (at + 1) % B.SIGNS.length; sign.value = B.SIGNS[at]; AR.snd("tap"); AR.buzz(10); put(); }); side();
  if (got){ const t = document.querySelector(".prp__top h1"); if (S.name) t.replaceChildren(document.createTextNode(S.name + ". "), el("b", null, "Prove it.")); document.querySelector(".prp__top .sub").textContent = PROOF.say("Last one", words()) + ". The chat wants proof."; }
  addEventListener("hashchange", () => location.reload());
})();
