/* Exile art: football jerseys and helmets, drawn here in code. Team colors and city names only: no logos, no photos, no player faces.
   One shape is written into the page once and every card points at it, so forty shirts cost about as much as one.
   ART.jersey("ARI", "85") and ART.helmet("SF") give back an <svg>. ART.team("ARI") gives the colors for anything else on a card. */
(function(){
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  /* c1 the shirt, c2 and c3 the trim, n the number, o its outline, g the light behind the shirt, k how the sleeve is striped, h the helmet, m its face mask */
  const T = {
    ARI:["Arizona","#A40227","#FFFFFF","#111111","#FFFFFF","#111111","#FF4D6D","band","#F4F4F6","#8F9AA3"],
    ATL:["Atlanta","#A71930","#111111","#C9CED2","#FFFFFF","#111111","#FF5470","band","#17171B","#8F9AA3"],
    BAL:["Baltimore","#3A1D8A","#111111","#C9A24A","#FFFFFF","#C9A24A","#8D6BFF","band","#15131C","#2B2738"],
    BUF:["Buffalo","#0B4BC0","#FFFFFF","#D50A0A","#FFFFFF","#D50A0A","#5C93FF","band","#F6F7FB","#E3E8F2"],
    CAR:["Carolina","#0085CA","#111111","#C6CBD0","#FFFFFF","#111111","#4CC4FF","band","#C6CBD0","#17171B"],
    CHI:["Chicago","#13295A","#F26522","#FFFFFF","#FFFFFF","#F26522","#FF8A4C","band3","#13295A","#8F9AA3"],
    CIN:["Cincinnati","#FB4F14","#111111","#FFFFFF","#FFFFFF","#111111","#FF9A6B","tiger","#FB4F14","#17171B"],
    CLE:["Cleveland","#4A2812","#FF5A1F","#FFFFFF","#FFFFFF","#FF5A1F","#FF8A4C","band3","#FF5A1F","#6B4A32"],
    DAL:["Dallas","#0A3166","#FFFFFF","#B9C2CB","#FFFFFF","#5E7A9C","#7FB0FF","band","#C3CBD3","#E1E6EC"],
    DEN:["Denver","#FC5A14","#12305E","#FFFFFF","#FFFFFF","#12305E","#FFA06B","side","#12305E","#FC5A14"],
    DET:["Detroit","#0C82C8","#C9D0D6","#FFFFFF","#FFFFFF","#C9D0D6","#5CC2FF","band3","#C9D0D6","#0C82C8"],
    GB:["Green Bay","#1F5A38","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FFD25E","band3","#FFB612","#1F5A38"],
    HOU:["Houston","#0B2B47","#EB1436","#FFFFFF","#FFFFFF","#EB1436","#FF6B82","side","#0B2B47","#EB1436"],
    IND:["Indianapolis","#0B4C93","#FFFFFF","#FFFFFF","#FFFFFF","#0B4C93","#6FB1FF","loop","#F6F7FB","#B9C2CB"],
    JAX:["Jacksonville","#00798C","#D7A22A","#111111","#FFFFFF","#D7A22A","#3FD3E6","band","#17171B","#17171B"],
    KC:["Kansas City","#D9152F","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FF6078","band3","#D9152F","#EDEFF3"],
    LV:["Las Vegas","#1B1C21","#C3CBD3","#FFFFFF","#E8ECF0","#5D646C","#C3CBD3","plain","#C3CBD3","#17171B"],
    LAC:["Los Angeles","#1590DA","#FFC20E","#FFFFFF","#FFFFFF","#FFC20E","#7CD0FF","loop","#F6F7FB","#FFC20E"],
    LAR:["Los Angeles","#0A44B8","#FFD100","#FFFFFF","#FFD100","#0A2C78","#FFD95C","loop","#0A44B8","#EDEFF3"],
    MIA:["Miami","#00969F","#FC5A14","#FFFFFF","#FFFFFF","#FC5A14","#46DDE6","band","#F6F7FB","#E3E8F2"],
    MIN:["Minnesota","#57299A","#FFC62F","#FFFFFF","#FFFFFF","#FFC62F","#A878FF","side","#57299A","#17171B"],
    NE:["New England","#0D2F63","#D11238","#C3CBD3","#FFFFFF","#D11238","#7FA8FF","band","#C3CBD3","#D11238"],
    NO:["New Orleans","#1B1B1F","#D3BC8D","#FFFFFF","#D3BC8D","#5B4C2C","#E9D6AD","plain","#D3BC8D","#17171B"],
    NYG:["New York","#113F96","#C9243F","#FFFFFF","#FFFFFF","#C9243F","#6E9BFF","band","#113F96","#C3CBD3"],
    NYJ:["New York","#146548","#FFFFFF","#111111","#FFFFFF","#111111","#4FD39B","band3","#146548","#17171B"],
    PHI:["Philadelphia","#0A5560","#111111","#C3CBD3","#FFFFFF","#111111","#4FC3CF","side","#0A5560","#17171B"],
    PIT:["Pittsburgh","#1B1B1F","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FFD25E","band3","#17171B","#8F9AA3"],
    SF:["San Francisco","#B3121D","#FFFFFF","#C4A664","#FFFFFF","#7E0A12","#FF6B6B","band3","#C4A664","#8F9AA3"],
    SEA:["Seattle","#0D2F63","#69BE28","#A5ACAF","#FFFFFF","#69BE28","#9BE65C","side","#0D2F63","#69BE28"],
    TB:["Tampa Bay","#C4142F","#FF7A1A","#3E3A35","#FFFFFF","#FF7A1A","#FF6B78","band","#8C8780","#17171B"],
    TEN:["Tennessee","#4495D2","#0F2A52","#D50A0A","#FFFFFF","#0F2A52","#9AD2FF","yoke","#0F2A52","#C3CBD3"],
    WSH:["Washington","#6E1A1A","#FFB612","#FFFFFF","#FFFFFF","#FFB612","#FFC95C","band3","#6E1A1A","#FFB612"],
  };
  const PLAIN = ["", "#2437C9", "#FFFFFF", "#8EA4FF", "#FFFFFF", "#0A1440", "#8EA4FF", "band", "#2437C9", "#DCE5FF"];      /* nobody's shirt: Exile's own blue */
  const NICK = {Cardinals:"ARI",Falcons:"ATL",Ravens:"BAL",Bills:"BUF",Panthers:"CAR",Bears:"CHI",Bengals:"CIN",Browns:"CLE",Cowboys:"DAL",Broncos:"DEN",Lions:"DET",Packers:"GB",Texans:"HOU",Colts:"IND",Jaguars:"JAX",Chiefs:"KC",Raiders:"LV",Chargers:"LAC",Rams:"LAR",Dolphins:"MIA",Vikings:"MIN",Patriots:"NE",Saints:"NO",Giants:"NYG",Jets:"NYJ",Eagles:"PHI",Steelers:"PIT","49ers":"SF",Seahawks:"SEA",Buccaneers:"TB",Titans:"TEN",Commanders:"WSH"};

  /* the cut of the shirt, and everything drawn on it. The colors come in from the card as --c1 to --c3. */
  const SHIRT = "M75 11C69 16 54 20 41 25 27 30 19 41 14 56L3 90C1 95 3 98 7 99L34 108C38 109 40 107 41 103L47 83C49 98 49 124 47 178L153 178C151 124 151 98 153 83L159 103C160 107 162 109 166 108L193 99C197 98 199 95 197 90L186 56C181 41 173 30 159 25 146 20 131 16 125 11 121 24 111 35 100 41 89 35 79 24 75 11Z";
  const SHELL = "M24 104C18 50 54 12 106 12 150 12 180 40 184 80 185 88 181 92 174 91L132 87C122 86 117 92 118 101L122 126C123 134 118 139 110 140L70 143C44 144 28 130 24 104Z";
  const DEFS = '<defs>'
    + '<linearGradient id="a-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity=".05"/><stop offset=".62" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".46"/></linearGradient>'
    + '<linearGradient id="a-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".2" stop-color="#000" stop-opacity=".12"/><stop offset=".42" stop-color="#fff" stop-opacity=".13"/><stop offset=".6" stop-color="#fff" stop-opacity=".03"/><stop offset=".8" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".56"/></linearGradient>'
    + '<radialGradient id="a-shine" cx=".36" cy=".2" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".72"/><stop offset=".28" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="a-under" x1="0" y1="0" x2=".25" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".58"/></linearGradient>'
    + '<pattern id="a-mesh" width="4.4" height="4.4" patternUnits="userSpaceOnUse"><circle cx="1.1" cy="1.1" r=".62" fill="#000" opacity=".24"/><circle cx="3.3" cy="3.3" r=".62" fill="#000" opacity=".24"/></pattern>'
    + '<clipPath id="a-cut"><path d="' + SHIRT + '"/></clipPath><clipPath id="a-dome"><path d="' + SHELL + '"/></clipPath></defs>'
    /* the shirt itself */
    + '<symbol id="a-shirt" viewBox="0 0 200 178"><g clip-path="url(#a-cut)"><path d="' + SHIRT + '" fill="var(--c1)"/><path d="' + SHIRT + '" fill="url(#a-mesh)"/></g></symbol>'
    /* sleeves: a few cuts, so ten cards do not look like one shirt in ten colors */
    + '<symbol id="a-band" viewBox="0 0 200 178"><g clip-path="url(#a-cut)" fill="none"><path d="M0 78L56 97M200 78L144 97" stroke="var(--c2)" stroke-width="13"/><path d="M0 78L56 97M200 78L144 97" stroke="var(--c3)" stroke-width="4.4"/></g></symbol>'
    + '<symbol id="a-band3" viewBox="0 0 200 178"><g clip-path="url(#a-cut)" fill="none"><path d="M0 66L58 85M200 66L142 85M0 86L54 104M200 86L146 104" stroke="var(--c2)" stroke-width="6"/><path d="M0 76L56 95M200 76L144 95" stroke="var(--c3)" stroke-width="6"/></g></symbol>'
    + '<symbol id="a-loop" viewBox="0 0 200 178"><g clip-path="url(#a-cut)" fill="none"><path d="M60 12C36 30 26 52 20 92M140 12C164 30 174 52 180 92" stroke="var(--c2)" stroke-width="13"/><path d="M60 12C36 30 26 52 20 92M140 12C164 30 174 52 180 92" stroke="var(--c1)" stroke-width="4"/></g></symbol>'
    + '<symbol id="a-side2" viewBox="0 0 200 178"><g clip-path="url(#a-cut)"><path d="M41 78C54 104 60 138 58 180L40 180ZM159 78C146 104 140 138 142 180L160 180Z" fill="var(--c2)"/><path d="M0 84L52 101 50 112 0 95ZM200 84L148 101 150 112 200 95Z" fill="var(--c2)"/></g></symbol>'
    + '<symbol id="a-yoke" viewBox="0 0 200 178"><g clip-path="url(#a-cut)"><path d="M0 0H200V52C168 40 150 46 134 60 118 50 82 50 66 60 50 46 32 40 0 52Z" fill="var(--c2)" opacity=".92"/><path d="M0 84L52 101 50 110 0 93ZM200 84L148 101 150 110 200 93Z" fill="var(--c3)"/></g></symbol>'
    + '<symbol id="a-tiger" viewBox="0 0 200 178"><g clip-path="url(#a-cut)" fill="var(--c2)"><path d="M18 40C30 48 40 50 56 46 42 58 28 58 12 54ZM10 62C24 70 34 72 48 68 36 80 22 80 5 76ZM4 84C18 92 30 94 42 90 32 102 18 100 0 94ZM182 40C170 48 160 50 144 46 158 58 172 58 188 54ZM190 62C176 70 166 72 152 68 164 80 178 80 195 76ZM196 84C182 92 170 94 158 90 168 102 182 100 200 94ZM47 104C56 110 62 110 70 106 64 118 56 120 47 118ZM47 130C56 136 62 136 70 132 64 144 56 146 47 144ZM153 104C144 110 138 110 130 106 136 118 144 120 153 118ZM153 130C144 136 138 136 130 132 136 144 144 146 153 144Z"/></g></symbol>'
    /* light, folds, seams and the collar: the same on every shirt */
    + '<symbol id="a-light" viewBox="0 0 200 178"><g clip-path="url(#a-cut)"><path d="' + SHIRT + '" fill="url(#a-side)"/><path d="' + SHIRT + '" fill="url(#a-top)"/>'
    + '<g fill="none" stroke="#000" stroke-linecap="round" opacity=".2" stroke-width="3.4"><path d="M47 84C56 78 62 70 66 58M153 84C144 78 138 70 134 58"/><path d="M52 118C62 126 72 146 74 172M148 122C138 130 130 148 128 174" stroke-width="5" opacity=".6"/></g>'
    + '<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".16" stroke-width="2.4"><path d="M52 82C60 77 66 68 69 58M148 82C140 77 134 68 131 58"/><path d="M58 122C68 132 78 150 79 174"/></g>'
    + '<path d="M47 83C46 66 48 50 58 30M153 83C154 66 152 50 142 30" fill="none" stroke="#000" stroke-width="1.6" opacity=".32"/></g>'
    + '<path d="M75 11C82 19 118 19 125 11 121 24 111 35 100 41 89 35 79 24 75 11Z" fill="var(--c1)"/><path d="M75 11C82 19 118 19 125 11 121 24 111 35 100 41 89 35 79 24 75 11Z" fill="#000" opacity=".52"/>'
    + '<path d="M73 10.500C77 26 88 38 100 45 112 38 123 26 127 10.500" fill="none" stroke="var(--c2)" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M73 10.500C77 26 88 38 100 45 112 38 123 26 127 10.500" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.200" transform="translate(0 3.400)"/>'
    + '<path d="' + SHIRT + '" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.5"/></symbol>'
    /* the helmet, facing right: turn it with CSS for the other team */
    + '<symbol id="a-helmet" viewBox="0 0 214 160">'
    + '<path d="M118 90L184 84C186 100 180 118 166 134L122 134Z" fill="#070B22"/>'
    + '<path d="' + SHELL + '" fill="var(--h)"/><g clip-path="url(#a-dome)"><path d="M12 96C16 40 60 3 118 9L122 22C70 14 34 50 30 104Z" fill="var(--c2)"/><path d="M12 90C18 40 60 6 116 12" fill="none" stroke="var(--c3)" stroke-width="3.600" transform="translate(5 6)"/>'
    + '<path d="' + SHELL + '" fill="url(#a-under)"/><path d="' + SHELL + '" fill="url(#a-shine)"/><path d="M176 92C150 88 132 84 124 88 116 92 117 100 119 108L110 142" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="5"/></g>'
    + '<path d="' + SHELL + '" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.600"/>'
    + '<circle cx="93" cy="112" r="9.500" fill="#000" opacity=".5"/><circle cx="93" cy="112" r="5.500" fill="#04071A"/><circle cx="93" cy="112" r="9.500" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.400"/>'
    + '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#000" stroke-opacity=".5" stroke-width="10"><path d="M119 103L196 107M121 124C146 134 172 138 190 137M184 86C204 96 206 122 190 138M164 104C167 116 164 128 158 134"/></g>'
    + '<g stroke="var(--m)" stroke-width="7"><path d="M119 103L196 107M121 124C146 134 172 138 190 137M184 86C204 96 206 122 190 138M164 104C167 116 164 128 158 134"/></g><g stroke="#fff" stroke-opacity=".5" stroke-width="1.700"><path d="M122 101.500L194 105.500M124 122.500C146 131.500 170 135.500 188 134.500M187 88C201 98 203 118 190 134"/></g></g>'
    + '<circle cx="120" cy="103" r="4.500" fill="#C9D3E6"/><circle cx="122" cy="124" r="4.500" fill="#C9D3E6"/></symbol>';

  function ready(){
    if (document.getElementById("a-art")) return;
    const box = document.createElement("div"); box.id = "a-art"; box.setAttribute("aria-hidden", "true"); box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    box.innerHTML = '<svg xmlns="' + NS + '" width="0" height="0">' + DEFS + '</svg>'; document.body.prepend(box);
  }
  const node = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };
  const use = id => node("use", {href:"#" + id, width:"100%", height:"100%"});
  const abbr = t => T[t] ? t : NICK[t] || NICK[String(t || "").split(" ").pop()] || "";
  function team(t){ const k = abbr(t), a = T[k] || PLAIN; return {k, city:a[0], c1:a[1], c2:a[2], c3:a[3], n:a[4], o:a[5], g:a[6], cut:a[7], h:a[8], m:a[9]}; }
  function paint(el, c){ [["c1", c.c1], ["c2", c.c2], ["c3", c.c3], ["g", c.g], ["h", c.h], ["m", c.m]].forEach(([k, v]) => el.style.setProperty("--" + k, v)); return el; }
  function svg(w, h, cls){ ready(); return node("svg", {viewBox:"0 0 " + w + " " + h, class:"art " + (cls || ""), "aria-hidden":"true", focusable:"false"}); }
  function text(t, x, y, size, fill, line, width, more){ const n = node("text", Object.assign({x, y, "text-anchor":"middle", "font-size":size, fill, stroke:line, "stroke-width":width, "stroke-linejoin":"round", "paint-order":"stroke"}, more)); n.textContent = t; return n; }

  function jersey(t, num){
    const c = typeof t === "object" ? t : team(t), s = paint(svg(200, 178, "art--jersey"), c), sleeve = {band:"a-band", band3:"a-band3", loop:"a-loop", side:"a-side2", yoke:"a-yoke", tiger:"a-tiger"}[c.cut];
    s.append(use("a-shirt")); if (sleeve) s.append(use(sleeve)); s.append(use("a-light"));
    const city = c.city.toUpperCase();
    if (city) s.append(text(city, 100, 63, city.length > 11 ? 9.4 : 11, c.n, "none", 0, {class:"art__city", "letter-spacing":city.length > 11 ? ".4" : "1"}));
    if (num !== undefined && num !== null && num !== "") s.append(text(String(num), 100, 139, 82, c.n, c.o, 7, {class:"art__num"}));
    return s;
  }
  function helmet(t, flip){
    const c = typeof t === "object" ? t : team(t), s = paint(svg(214, 160, "art--helmet"), c), g = node("g", flip ? {transform:"translate(214 0) scale(-1 1)"} : {}); g.append(use("a-helmet"));
    const pale = lum(c.h) > .5, word = text(c.k || "E", flip ? 214 - 78 : 78, 91, c.k.length > 2 ? 37 : 46, pale ? c.c1 : c.n === c.h ? c.c2 : "#fff", pale ? "#fff" : "rgba(0,0,0,.55)", 5, {class:"art__num", transform:"rotate(" + (flip ? 5 : -5) + " " + (flip ? 136 : 78) + " 80)"});
    s.append(g, word); return s;
  }
  function lum(hex){ const v = parseInt(String(hex).slice(1), 16); return (.299 * (v >> 16) + .587 * (v >> 8 & 255) + .114 * (v & 255)) / 255; }

  window.ART = {jersey, helmet, team, abbr, paint, teams:Object.keys(T)};
})();
