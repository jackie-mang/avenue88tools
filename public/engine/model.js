/* Navis 3D model engine. Shared by every project page on navislivinggroup.com and avenue88tools.com.
   Edit this file (in src/engine/), then run: node build.mjs */
(function(){
'use strict';
var P = PROJECT, $ = function(id){ return document.getElementById(id); };
/* page style: 1 = Thomson Reserve / Amberwood layout, 2 = One Chuan Grove / Wynwood layout (set on <html data-ui>) */
var UI2 = document.documentElement.getAttribute('data-ui') === '2', DOCKW = UI2 ? 'panel' : 'filters';
/* size text, or nothing while the developer has not released sizes */
function SZ(v, pre, post){ return v ? (pre || '') + v.toLocaleString() + ' sq ft' + (post || '') : ''; }
/* stacks carry layout codes (One Chuan Grove, Wynwood): the unit card names the layout */
var HASLAY = P.stacks.some(function(s){ return !!s.lay; });
var PTS = ['north','north-north-east','north-east','east-north-east','east','east-south-east','south-east','south-south-east','south','south-south-west','south-west','west-south-west','west','west-north-west','north-west','north-north-west'];
var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function ptWord(b){ return PTS[Math.round((((b % 360) + 360) % 360) / 22.5) % 16]; }
function ord(n){ return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'); }
function pad(n){ return (n < 10 ? '0' : '') + n; }
function clock(m){ var h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + pad(mm) + (h < 12 ? ' am' : ' pm'); }
function span(m){ var h = Math.floor(m / 60), mm = m % 60; return (h ? h + ' h' : '') + (h && mm ? ' ' : '') + (mm || !h ? mm + ' min' : ''); }
function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }

/* ---------- units, prices ---------- */
var typeOf = {}; P.types.forEach(function(t){ typeOf[t.id] = t; });
/* OCG: a stack may hold a different unit type on some storeys (s.tf = {floor: typeId}) */
function tOf(s, f){ return (s.tf && f != null && s.tf[f]) ? s.tf[f] : s.t; }
function layOf(n, f){ var S = byN[n].s; return (S.lf && S.lf[f]) || S.lay || ''; }
function tSet(s){ var o = [s.t]; if(s.tf) for(var k in s.tf) if(o.indexOf(s.tf[k]) < 0) o.push(s.tf[k]); return o; }
var blocks = {}; P.stacks.forEach(function(s){ (blocks[s.b] = blocks[s.b] || []).push(s); });
var FRAMED = false; try{ FRAMED = window.self !== window.top; }catch(e){ FRAMED = true; }
var SHOWPX = P.showPrice !== false; if(P.home){ $('home').href = P.home; $('home').querySelector('span').textContent = P.homeLabel || 'Home'; $('home').setAttribute('aria-label', 'Back to ' + (P.homeLabel || 'home')); }
if(FRAMED && P.agentEdition) $('home').hidden = true;   /* shown inside the guide page: there is nothing to go back to */
var PX = P.prices || {}, SOLD = {}; (P.sold || []).forEach(function(k){ SOLD[k] = 1; });
function key(f, n){ return pad(f) + pad(n); }
function status(f, n){ var k = key(f, n); return SOLD[k] ? 'sold' : PX[k] ? 'open' : 'none'; }
function money(k){ return '$' + (k * 1000).toLocaleString('en-SG'); }
function short(k){ return '$' + (k / 1000).toFixed(2) + 'M'; }
var nUnits = 0, nOpen = 0; P.stacks.forEach(function(s){ for(var f = s.lo; f <= s.hi; f++){ nUnits++; if(status(f, s.n) === 'open') nOpen++; } });
$('pname').textContent = P.name;
$('tally').textContent = P.tally ? P.tally : Object.keys(blocks).length + ' blocks, ' + nUnits + ' units' + (P.prices ? ', ' + nOpen + ' available' : '');
$('note').appendChild(document.createTextNode(P.note + ' '));
var dOpen = el('button', null, 'How this is worked out'); dOpen.type = 'button'; $('note').appendChild(dOpen);
(P.method || []).forEach(function(t){ $('method').appendChild(el('li', null, t)); });
/* agent edition: the salesperson's details come from agent.js (window.AGENT), the one file an agent edits */
var AG = P.agentEdition ? (window.AGENT || null) : null;
/* price analysis: each available unit carries rounded comparisons worked out when the page was built */
/* the real figures are scrambled per unit; only a link from the agent (ending in that unit's code) opens them */
var paOpen = false, paCodes = {}; try{ paCodes = JSON.parse(localStorage.getItem('pa-codes') || '{}') || {}; }catch(e){ paCodes = {}; }
function paSave(){ try{ localStorage.setItem('pa-codes', JSON.stringify(paCodes)); }catch(e){} }
function paRead(k){
  var enc = P.analysisEnc && P.analysisEnc[k], cd = paCodes[k]; if(!enc || !cd) return null;
  try{
    var seedS = unescape(encodeURIComponent(cd + ':' + k)), h = 0x811c9dc5, i; for(i = 0; i < seedS.length; i++) h = Math.imul(h ^ seedS.charCodeAt(i), 0x01000193) >>> 0;
    var raw = atob(enc), a = h, out = '';
    for(i = 0; i < raw.length; i++){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); out += String.fromCharCode(raw.charCodeAt(i) ^ (((t ^ (t >>> 14)) >>> 0) & 255)); }
    if(out.slice(0, 3) !== 'PA1') return null; return JSON.parse(decodeURIComponent(escape(out.slice(3))));
  }catch(e){ return null; }
}
function usd(v){ return '$' + Math.abs(v).toLocaleString(); }
function moreLess(d){ return d === 0 ? 'the same price' : usd(d) + (d > 0 ? ' more' : ' less'); }
function nth(n){ var t = n % 100, u = n % 10; return n + (t > 10 && t < 14 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); }
var paLast = null;
function paMask(v){ return '<span class="mask" aria-label="hidden until unlocked">$' + Math.abs(v).toLocaleString().replace(/\d/g, '•') + '</span>'; }
/* a small north-up site map of the stacks the analysis talks about */
function paMap(r, others){
  var N = (P.planNorth || 0) * Math.PI / 180, c = Math.cos(N), sn = Math.sin(N), NS = 'http://www.w3.org/2000/svg';
  function R(q){ return [q[0] * c - q[1] * sn, q[0] * sn + q[1] * c]; }
  function mk(t, at, txt){ var e = document.createElementNS(NS, t); for(var k in at) e.setAttribute(k, at[k]); if(txt != null) e.textContent = txt; return e; }
  function cen(pp){ var x = 0, y = 0; pp.forEach(function(q){ x += q[0]; y += q[1]; }); return [x / pp.length, y / pp.length]; }
  var hot = {}; hot[r.s.n] = 1; others.forEach(function(n){ if(!hot[n]) hot[n] = 2; });
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, all = P.stacks.map(function(s){ return { s: s, p: s.p.map(R) }; });
  all.forEach(function(o){ if(hot[o.s.n]) o.p.forEach(function(q){ x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); });
  var pad2 = Math.max(30, .2 * Math.max(x1 - x0, y1 - y0)), w = x1 - x0 + pad2 * 2, h = y1 - y0 + pad2 * 2; if(h < w * .55){ y0 -= (w * .55 - h) / 2; h = w * .55; } if(w < h * .9){ x0 -= (h * .9 - w) / 2; w = h * .9; }
  var u = w / 100, svg = mk('svg', { id: 'pa-map', viewBox: (x0 - pad2) + ' ' + (y0 - pad2) + ' ' + w + ' ' + h, role: 'img', 'aria-label': 'Site map of stack ' + pad(r.s.n) + ' and the stacks it is compared with, north at the top' });
  var blocks = {}, hots = [], small = u > 1.5;
  all.forEach(function(o){ var k = hot[o.s.n] || 0; if(k) hots.push(cen(o.p)); else (blocks[o.s.b] = blocks[o.s.b] || []).push(cen(o.p));
    svg.appendChild(mk('polygon', { points: o.p.map(function(q){ return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '), fill: k === 1 ? '#f2d13a' : k === 2 ? 'var(--am)' : 'var(--sold)', 'fill-opacity': k ? 1 : .32, stroke: 'var(--ink)', 'stroke-opacity': k ? .9 : .25, 'stroke-width': u * .35 })); });
  var me = cen(R ? all.filter(function(o){ return o.s.n === r.s.n; })[0].p : []);
  all.slice().sort(function(a, b){ return (hot[a.s.n] === 1) - (hot[b.s.n] === 1); }).forEach(function(o){ var k = hot[o.s.n] || 0, m = cen(o.p), a = (o.s.brg) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
    if(k){ var reach = Math.max.apply(null, o.p.map(function(q){ return (q[0] - m[0]) * dx + (q[1] - m[1]) * dy; })), ax = m[0] + dx * (reach + u), ay = m[1] + dy * (reach + u), bx = ax + dx * u * 9, by = ay + dy * u * 9, col = k === 1 ? 'var(--accent)' : 'var(--am)';
      svg.appendChild(mk('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: col, 'stroke-width': u * 1.1, 'stroke-linecap': 'round' }));
      svg.appendChild(mk('polygon', { points: [[bx + dx * u * 3.2, by + dy * u * 3.2], [bx - dy * u * 2, by + dx * u * 2], [bx + dy * u * 2, by - dx * u * 2]].map(function(q){ return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '), fill: col })); }
    if(k === 2){ var ex = m[0] - me[0], ey = m[1] - me[1], ed = Math.hypot(ex, ey) || 1; if(ed < u * 9.5) m = [me[0] + ex / ed * u * 9.5, me[1] + ey / ed * u * 9.5]; }
    if(k) svg.appendChild(mk('circle', { cx: m[0], cy: m[1], r: u * 4.3, fill: k === 1 ? '#f2d13a' : 'var(--am)', stroke: 'var(--ink)', 'stroke-width': u * .4 }));
    if(k || (!small && paOpen)) svg.appendChild(mk('text', { x: m[0], y: m[1] + u * (k ? 1.8 : 1.2), 'text-anchor': 'middle', 'font-size': u * (k ? 5 : 3.4), 'font-weight': k ? 700 : 500, 'fill-opacity': k ? 1 : .55, style: k ? 'fill:#15201b' : '' }, k === 2 && !paOpen ? '?' : pad(o.s.n))); });
  Object.keys(blocks).forEach(function(bk){ var m = cen(blocks[bk]); hots.forEach(function(hc){ var dx = m[0] - hc[0], dy = m[1] - hc[1], d = Math.hypot(dx, dy) || 1; if(d < u * 11){ m = [hc[0] + dx / d * u * 11, hc[1] + dy / d * u * 11 + u * 1.5]; } }); if(m[0] < x0 - pad2 + u * 8 || m[0] > x0 - pad2 + w - u * 8 || m[1] < y0 - pad2 + u * 6 || m[1] > y0 - pad2 + h - u * 4) return;
    if(!paOpen && Number(bk) !== r.s.b) return;
    var t = mk('text', { x: m[0], y: m[1], 'text-anchor': 'middle', 'font-size': u * 4.2, 'font-weight': 700, stroke: 'var(--bg-hi)', 'stroke-width': u * 1.2, 'paint-order': 'stroke' }, 'Blk ' + bk); svg.appendChild(t); });
  var nx = x0 - pad2 + w - u * 7, ny = y0 - pad2 + u * 13;
  svg.appendChild(mk('polygon', { points: [[nx, ny - u * 8], [nx - u * 2.6, ny - u * 1], [nx + u * 2.6, ny - u * 1]].map(function(q){ return q.join(','); }).join(' '), fill: 'var(--ink)' }));
  svg.appendChild(mk('text', { x: nx, y: ny + u * 3.6, 'text-anchor': 'middle', 'font-size': u * 4.4, 'font-weight': 700 }, 'N'));
  var bar = 20, sx = x0 - pad2 + u * 5, sy = y0 - pad2 + h - u * 5;
  svg.appendChild(mk('line', { x1: sx, y1: sy, x2: sx + bar, y2: sy, stroke: 'var(--ink)', 'stroke-width': u * .8 }));
  svg.appendChild(mk('text', { x: sx + bar + u * 2, y: sy + u * 1.4, 'font-size': u * 3.8 }, bar + ' m'));
  return svg;
}
function showPA(r, f){
  var A = P.analysis && f ? P.analysis[key(f, r.s.n)] : null, box = $('pa'); box.hidden = !A; if(!A){ paLast = null; return; } paLast = [r, f];
  var real = paRead(key(f, r.s.n)); paOpen = !!real; if(real) A = real;
  function li(ul, html){ var e = el('li'); e.innerHTML = html; ul.appendChild(e); }
  function M(v){ return '$' + (v / 1e6).toFixed(3) + 'M'; }
  var free = $('pa-free'); free.textContent = '';
  var k = A.rank, pos = k[0] === 1 ? 'The lowest price' : k[0] === k[1] ? 'The highest price' : 'The ' + nth(k[0]) + ' lowest price';
  li(free, k[1] > 1 ? '<b>' + pos + '</b> of the ' + k[1] + ' available ' + k[2].toLocaleString() + ' sq ft homes, which run from ' + M(k[3]) + ' to ' + M(k[4]) + '.' : 'The only ' + k[2].toLocaleString() + ' sq ft home still available.');
  if(A.step) li(free, 'In this stack, each storey up adds about <b>' + usd(A.step) + '</b>.');
  var full = $('pa-full'); full.textContent = ''; var dot = '<span class="mask" aria-label="hidden until unlocked">••</span>', dot1 = '<span class="mask" aria-label="hidden until unlocked">•</span>';
  if(A.stack.length){
    full.appendChild(el('h4', null, 'Other floors in this stack')); var u1 = el('ul');
    A.stack.forEach(function(q){ var df = q[0] - f; li(u1, '#' + pad(q[0]) + '-' + pad(r.s.n) + ', ' + Math.abs(df) + (Math.abs(df) === 1 ? ' storey ' : ' storeys ') + (df > 0 ? 'up' : 'down') + ': <b>' + (paOpen ? moreLess(q[1]) : paMask(q[1] || 1000) + (df > 0 ? ' more' : ' less')) + '</b>'); });
    full.appendChild(u1);
  }
  if(A.across.length){
    full.appendChild(el('h4', null, 'Same size in other stacks, at this height')); var u2 = el('ul');
    A.across.forEach(function(q){ li(u2, '#' + pad(q[2]) + '-' + (paOpen ? pad(q[0]) : dot) + ' (Blk ' + (paOpen ? q[1] : dot1) + (q[5] ? ', ' + q[5] : '') + ', faces ' + q[4] + ') is <b>' + (q[3] === 0 ? 'the same price' : usd(q[3]) + (q[3] > 0 ? ' more' : ' less')) + '</b>'); });
    full.appendChild(u2);
  }
  full.appendChild(el('h4', null, 'How this stack is priced'));
  var seen = A.gaps.map(function(q){ return q[0]; }); if(paOpen) A.across.forEach(function(q){ seen.push(q[0]); });
  full.appendChild(paMap(r, seen));
  var keyrow = el('div'); keyrow.id = 'pa-key'; keyrow.innerHTML = '<span><i style="background:#f2d13a"></i>Stack ' + pad(r.s.n) + ' (this unit)</span><span><i style="background:var(--am)"></i>Stacks it is compared with</span><span>Arrows show where each faces</span>'; full.appendChild(keyrow);
  var u3 = el('ul');
  if(A.n_same) li(u3, 'Floor for floor, this is ' + (A.pos === 0 ? '<b>the lowest priced</b> of the ' + (A.n_same + 1) + ' stacks of this size.' : A.pos === A.n_same ? '<b>the highest priced</b> of the ' + (A.n_same + 1) + ' stacks of this size.' : 'priced above <b>' + A.pos + ' of the ' + A.n_same + '</b> other stacks of this size.'));
  A.gaps.forEach(function(q){ var sn = paOpen ? pad(q[0]) : dot; li(u3, 'Typically <b>' + (paOpen ? (q[2] === 0 ? 'level with' : usd(q[2]) + (q[2] > 0 ? ' above' : ' below')) : paMask(q[2] || 1000) + (q[2] >= 0 ? ' above' : ' below')) + '</b> stack ' + sn + ' on the same floor. Stack ' + sn + ' is in Blk ' + (paOpen ? q[1] : dot1) + (q[5] ? ', ' + q[5] : '') + ', faces ' + q[3] + (q[4] ? ', with ' + q[4][0] + ' about ' + q[4][1] + ' m ahead.' : ', with nothing within 250 m ahead.')); });
  li(u3, 'This stack faces ' + A.face + '. ' + (A.front ? 'Straight ahead: ' + A.front[0] + ', about ' + A.front[1] + ' m.' : 'No building within 250 m straight ahead.') + ' The sun guide below shows the sun inside.');
  if(P.stackNotes && P.stackNotes[r.s.n]) li(u3, P.stackNotes[r.s.n]);
  full.appendChild(u3);
  $('pa-lock').hidden = paOpen; $('pa-relock').hidden = !paOpen;
  $('pa-open').href = $('cta-a').href; $('pa-lock-t').textContent = 'The hidden figures are in the full analysis for this unit. Ask ' + AG.name.split(' ')[0] + ' on WhatsApp and you will get a link that opens them.';
  $('pa-fine').textContent = 'Asking prices: ' + P.priceSource + ', ' + P.priceAsOf + '. Floor and stack differences are worked out from the developer\'s public booking prices as of ' + P.analysisAsOf + ' and rounded. They describe price differences, not value, and can change without notice.';
}
function agWho(){ return AG.name + ' (CEA Reg. No. ' + AG.cea + '), a salesperson of ' + AG.agency + ' (Estate Agent Licence No. ' + AG.agencyLicence + ')'; }
function waLink(msg){ return 'https://wa.me/' + String(AG.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(msg); }
$('disc-text').textContent = AG ? P.disclaimer.replace('{AGENT}', agWho()) : P.disclaimer.replace('{AGENT}', 'a salesperson of Huttons Asia Pte Ltd');
if(AG){
  $('ag-name').textContent = AG.name + (AG.brand ? ' · ' + AG.brand : '');
  $('ag-line').textContent = 'CEA ' + AG.cea + ' · ' + AG.agency + ' (' + AG.agencyLicence + ')';
  $('pa-relock').addEventListener('click', function(){ if(paLast){ delete paCodes[key(paLast[1], paLast[0].s.n)]; paSave(); showPA(paLast[0], paLast[1]); } layout(); });
  $('ag-wa').href = waLink('Hi ' + AG.name.split(' ')[0] + ', I am looking at your ' + P.name + ' 3D model and have a question.');
}
dOpen.addEventListener('click', function(){ $('disc').hidden = false; });
/* extra info sheets (schools, prices); content is built by the page's own build script */
function estBind(box, E){
  if(!box.querySelector('.bub')) return estFill(box, E);
  var r = box.querySelector('input'), b = box.querySelector('.bub'), tb = box.querySelector('tbody');
  function f(v){ return '$' + (+v).toLocaleString('en-SG'); }
  function m(v){ return '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1000) + 'k'); }
  box.querySelector('.rmin').textContent = f(E.lo); box.querySelector('.rmax').textContent = f(E.hi);
  function place(){ var p = (r.value - E.lo) / (E.hi - E.lo), w = r.offsetWidth, th = 18; b.style.left = (th / 2 + p * (w - th)) + 'px'; }
  function draw(){ var p = +r.value; b.textContent = f(p) + ' psf'; place(); tb.innerHTML = '';
    E.rows.forEach(function(t){ var tr = document.createElement('tr');
      [t[0], t[1] === t[2] ? t[1].toLocaleString('en-SG') + ' sq ft' : t[1] + ' to ' + t[2] + ' sq ft', t[1] === t[2] ? m(t[1] * p) : m(t[1] * p) + ' to ' + m(t[2] * p)].forEach(function(x, i){ var td = document.createElement('td'); if(i) td.className = 'n'; td.textContent = x; tr.appendChild(td); });
      tb.appendChild(tr); }); }
  r.min = E.lo; r.max = E.hi; r.step = E.step; r.value = E.start; r.addEventListener('input', draw); window.addEventListener('resize', place); draw();
  return place;
}
function estFill(box, E){
  var r = box.querySelector('input'), out = box.querySelector('.big'), tb = box.querySelector('tbody');
  function m(v){ return '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v / 1000) + 'k'); }
  function draw(){ var p = +r.value; out.textContent = '$' + p.toLocaleString('en-SG') + ' psf';
    tb.innerHTML = ''; E.rows.forEach(function(t){ var tr = document.createElement('tr'); var a = el('td', null, t[0]); var b = el('td', 'n', t[1] === t[2] ? t[1].toLocaleString('en-SG') + ' sq ft' : t[1] + ' to ' + t[2] + ' sq ft');
      var c = el('td', 'n', t[1] === t[2] ? m(t[1] * p) : m(t[1] * p) + ' to ' + m(t[2] * p)); tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tb.appendChild(tr); }); }
  r.min = E.lo; r.max = E.hi; r.step = E.step; r.value = E.start; r.addEventListener('input', draw); draw();
}
if(P.extras && P.extras.length){
  $('xrow').hidden = false;
  P.extras.forEach(function(x){ var b = el('button', 'chip', x.label); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function(){ $('xs-h').textContent = x.title; $('xs-body').innerHTML = x.html;
      $('xs').hidden = false; [].forEach.call($('xs-body').querySelectorAll('.est'), function(bx){ estBind(bx, P.est); }); $('xs').querySelector('.sheet').scrollTop = 0; });
    $('xrow').appendChild(b); });
}
$('xs-close').addEventListener('click', function(){ $('xs').hidden = true; });
$('xs').addEventListener('click', function(ev){ if(ev.target === this) this.hidden = true; });
/* one panel: the unit's details sit under the filters, in the same panel */
setTimeout(function(){ if(document.querySelectorAll('#types .chip').length > 6) $('types').classList.add('many'); layout(); }, 0);
var ONE = P.onePanel !== false;
$('dock-toggle').textContent = 'Hide ' + DOCKW;
if(ONE){ $('app').classList.add('one'); $('dock').appendChild($('card')); $('dock').appendChild($('agent')); }
$('dock-toggle').addEventListener('click', function(){
  var off = $('app').classList.toggle('dock-off'); this.textContent = off ? 'Show ' + DOCKW : 'Hide ' + DOCKW; this.setAttribute('aria-expanded', String(!off)); layout();
});
var gateOn = false;
$('disc-close').addEventListener('click', function(){
  if(gateOn && P.ack){
    gateOn = false; this.textContent = 'Close';
    try{ localStorage.setItem(P.ack.key, new Date().toISOString()); }catch(e){}
    try{
      var body = JSON.stringify({v: P.ack.ver, t: new Date().toISOString(), ref: document.referrer || '', sw: screen.width, sh: screen.height, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || ''});
      if(navigator.sendBeacon) navigator.sendBeacon(P.ack.url, new Blob([body], {type: 'application/json'}));
      else fetch(P.ack.url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: body, keepalive: true}).catch(function(){});
    }catch(e){}
  }
  $('disc').hidden = true;
});
if(P.ack && location.protocol !== 'file:'){     /* the disclaimer opens first, once per device per version */
  var seenAck = false; try{ seenAck = !!localStorage.getItem(P.ack.key); }catch(e){}
  if(!seenAck){ gateOn = true; $('disc-close').textContent = 'I understand'; $('disc').hidden = false; }
}

/* ---------- scene ---------- */
var canvas = $('c'), renderer;
try{ renderer = new THREE.WebGLRenderer({canvas: canvas, antialias: true, alpha: true}); }catch(e){ $('fail').hidden = false; return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(36, 1, 1, 5000);
var controls = new THREE.OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .09; controls.maxPolarAngle = Math.PI * .485; controls.minDistance = 40; controls.maxDistance = 1100;
var FOCUS = new THREE.Vector3(P.focus[0], 6 + (P.terrain ? (P.terrain.lo + P.terrain.hi) / 2 : 0), P.focus[1]); controls.target.copy(FOCUS);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa79f, .8));
var sunLight = new THREE.DirectionalLight(0xffffff, .55); scene.add(sunLight); scene.add(sunLight.target); sunLight.target.position.copy(FOCUS);
sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048); sunLight.shadow.bias = -.0006; sunLight.shadow.normalBias = .35;
var SR = P.radius + 150, sc = sunLight.shadow.camera; sc.left = -SR; sc.right = SR; sc.top = SR; sc.bottom = -SR; sc.near = 10; sc.far = 1400; sc.updateProjectionMatrix();

/* ground height: flat, unless the project sits on a raised shelf (P.terrain) */
var GND = function(){ return 0; }, plateau = null;
if(P.terrain){
  (function(){
    var G = P.terrain, SITE = G.site, GL = [G.b[0] - G.a[0], G.b[1] - G.a[1]], GLL = GL[0] * GL[0] + GL[1] * GL[1];
    plateau = function(x, z){ var t = ((x - G.a[0]) * GL[0] + (z - G.a[1]) * GL[1]) / GLL; t = t < 0 ? 0 : t > 1 ? 1 : t; return G.lo + (G.hi - G.lo) * t; };
    function siteDist(x, z){
      var inside = false, best = 1e18, nx = 0, nz = 0, n = SITE.length;
      for(var i = 0, j = n - 1; i < n; j = i++){
        var ax = SITE[j][0], az = SITE[j][1], bx = SITE[i][0], bz = SITE[i][1];
        if((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
        var ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, t = L2 ? ((x - ax) * ex + (z - az) * ez) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        var px = ax + ex * t, pz = az + ez * t, d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
        if(d2 < best){ best = d2; nx = x - px; nz = z - pz; }
      }
      var d = Math.sqrt(best); if(d > 1e-6){ nx /= d; nz /= d; }
      return {d: inside ? 0 : d, nz: nz};
    }
    /* on the road side the shelf drops to road level over a short bank; elsewhere the neighbours share it and it eases down further out */
    GND = function(x, z){
      var r = siteDist(x, z), h = plateau(x, z);
      if(r.d <= 0) return h;
      if(r.nz > .3) return h * Math.max(0, 1 - r.d / 18);
      if(r.d < 110) return h;
      var k = Math.min(1, (r.d - 110) / 260); k = k * k * (3 - 2 * k); return h * (1 - k);
    };
  })();
}
/* a ground sheet draped over the terrain: corners go round the quad, top-left first */
function drape(c0, c1, c2, c3, nx, nz, lift){
  var pos = [], uv = [], idx = [];
  for(var j = 0; j <= nz; j++) for(var i = 0; i <= nx; i++){
    var u = i / nx, v = j / nz, x = c0[0] + (c1[0] - c0[0]) * u + (c3[0] - c0[0]) * v + (c2[0] - c1[0] - c3[0] + c0[0]) * u * v, z = c0[1] + (c1[1] - c0[1]) * u + (c3[1] - c0[1]) * v + (c2[1] - c1[1] - c3[1] + c0[1]) * u * v;
    pos.push(x, GND(x, z) + lift, z); uv.push(u, 1 - v);
    if(i < nx && j < nz){ var a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* ground: the developer's site plan, laid flat at true scale */
var tex = new THREE.TextureLoader().load(P.plan.src, function(){ dirty = true; });
tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
var ground, catchers = [];
if(P.terrain){
  var hw = P.plan.w / 2, hd = P.plan.h / 2, planGeo = drape([-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], 120, 60, .12);
  ground = new THREE.Mesh(planGeo, new THREE.MeshBasicMaterial({map: tex})); ground.renderOrder = 1; scene.add(ground); catchers.push(planGeo);
  (function(){     /* the shelf's edge, so the raised site reads as a plinth */
    var pos = [], S2 = P.terrain.site, n = S2.length;
    for(var i = 0; i < n; i++){ var a = S2[i], b = S2[(i + 1) % n], ha = plateau(a[0], a[1]), hb = plateau(b[0], b[1]); pos.push(a[0],0,a[1], b[0],0,b[1], b[0],hb,b[1], a[0],0,a[1], b[0],hb,b[1], a[0],ha,a[1]); }
    var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals();
    var sk = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({color: 0xb9c4bb, side: THREE.DoubleSide})); sk.receiveShadow = true; scene.add(sk);
  })();
} else { ground = new THREE.Mesh(new THREE.PlaneGeometry(P.plan.w, P.plan.h), new THREE.MeshBasicMaterial({map: tex})); ground.rotation.x = -Math.PI / 2; scene.add(ground); }
if(P.under){     /* a wider aerial photo under the site plan: corners go round the quad, top-left first */
  var uc = P.under.c, ug = P.terrain ? drape(uc[0], uc[1], uc[2], uc[3], 150, 110, -.3) : drape(uc[0], uc[1], uc[2], uc[3], 1, 1, -.3); if(P.terrain) catchers.push(ug);
  var ut = new THREE.TextureLoader().load(P.under.src, function(){ dirty = true; }); ut.anisotropy = tex.anisotropy;
  scene.add(new THREE.Mesh(ug, new THREE.MeshBasicMaterial({map: ut, side: THREE.DoubleSide})));
}

/* surroundings: wider ground, roads, canal and neighbouring buildings from the map data */
var A = P.around_map, solids = [];
if(A){
  var far = new THREE.Mesh(new THREE.CircleGeometry(A.radius, 64), new THREE.MeshBasicMaterial({color: 0xcbd6c4}));
  far.rotation.x = -Math.PI / 2; far.position.y = P.under ? -.6 : -.12; scene.add(far);
  var ribbon = function(list, width, color, y){
    var pos = [];
    list.forEach(function(r){
      for(var i = 0; i < r.p.length - 1; i++){
        var a = r.p[i], b = r.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz) || 1, nx = -dz / L * width / 2, nz = dx / L * width / 2;
        var ex = dx / L * width / 2, ez = dz / L * width / 2;      /* run each piece past its ends so bends close up */
        var p1 = [a[0] - ex + nx, a[1] - ez + nz], p2 = [a[0] - ex - nx, a[1] - ez - nz], p3 = [b[0] + ex - nx, b[1] + ez - nz], p4 = [b[0] + ex + nx, b[1] + ez + nz];
        pos.push(p1[0], y, p1[1], p3[0], y, p3[1], p2[0], y, p2[1], p1[0], y, p1[1], p4[0], y, p4[1], p3[0], y, p3[1]);
      }
    });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: color, side: THREE.DoubleSide})));
  };
  ribbon(A.water, 9, 0x8fb8c4, -.09);
  /* one ribbon per width; pieces marked top are drawn over the site plan where a mapped road leaves the brochure's road */
  var groups = {}; A.roads.forEach(function(r){ var k = (r.w || 7.5) + '|' + (r.top ? 1 : 0); (groups[k] = groups[k] || []).push(r); });
  Object.keys(groups).forEach(function(k){ var q = k.split('|'); ribbon(groups[k], +q[0], A.roadColor || 0xeef0ec, q[1] === '1' ? .05 : -.06); });
  var nbMat = new THREE.MeshLambertMaterial({color: 0xe9e4d8}), nbEdge = new THREE.LineBasicMaterial({color: 0x8d9189});
  A.neigh.forEach(function(n){
    if(n.polys){     /* true outlines at a stated height */
      n.polys.forEach(function(poly){
        var sh = new THREE.Shape(); poly.forEach(function(q, i){ sh[i ? 'lineTo' : 'moveTo'](q[0], -q[1]); });
        var gx = 0, gz = 0; poly.forEach(function(q){ gx += q[0]; gz += q[1]; });
        var pg = new THREE.ExtrudeGeometry(sh, {depth: n.h, bevelEnabled: false}); pg.rotateX(-Math.PI / 2); pg.translate(0, GND(gx / poly.length, gz / poly.length), 0);
        var pm = new THREE.Mesh(pg, nbMat); pm.castShadow = true; pm.receiveShadow = true; scene.add(pm); solids.push(pm);
        if(n.h > 9) scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(pg), nbEdge));
      });
      return;
    }
    var ht = n.lev * A.storey, geo = new THREE.BoxGeometry(n.w, ht, n.d), m = new THREE.Mesh(geo, nbMat);
    m.position.set(n.c[0], ht / 2, n.c[1]); m.rotation.y = n.a * Math.PI / 180; m.castShadow = true; m.receiveShadow = true; scene.add(m); solids.push(m);
    var e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), nbEdge); e.position.copy(m.position); e.rotation.copy(m.rotation); scene.add(e);
  });
}
/* shadows fall on a clear sheet just above the plan, so the plan keeps its own colours */
var shadeMat = new THREE.ShadowMaterial({opacity: .3, depthWrite: false}), shade = {material: shadeMat};
if(catchers.length) catchers.forEach(function(cg){ var cm = new THREE.Mesh(cg, shadeMat); cm.position.y = .3; cm.receiveShadow = true; cm.renderOrder = 2; scene.add(cm); });
else { var sp = new THREE.Mesh(new THREE.PlaneGeometry(2 * SR, 2 * SR), shadeMat); sp.rotation.x = -Math.PI / 2; sp.position.set(FOCUS.x, .08, FOCUS.z); sp.receiveShadow = true; sp.renderOrder = 2; scene.add(sp); }

/* ---------- stacks: one slab per unit ---------- */
var F = P.storey, meshes = [], byN = {};
function roofLabel(n){
  var cv = document.createElement('canvas'); cv.width = cv.height = 96; var g = cv.getContext('2d');
  g.font = '700 54px "Bricolage Grotesque",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if(UI2 && !P.roofInk){
    g.beginPath(); g.arc(48, 48, 43, 0, 2 * Math.PI); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke();
    g.font = '700 48px "Bricolage Grotesque",system-ui,sans-serif'; g.fillStyle = '#111111'; g.fillText(pad(n), 48, 51);
  } else {
    if(P.roofInk || UI2){ g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(pad(n), 48, 52); }
    g.fillStyle = P.roofInk || 'rgba(255,255,255,.96)'; g.fillText(pad(n), 48, 52);
  }
  var t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
function lam(c){ return new THREE.MeshLambertMaterial({color: c, transparent: true, opacity: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}); }
var hiMat = new THREE.MeshLambertMaterial({color: 0xffd84a, emissive: 0x7a5a00, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
var hiEdge = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0x15201b})); hiEdge.visible = false; scene.add(hiEdge);
P.stacks.forEach(function(s){
  var T = typeOf[s.t], g = new THREE.Group();
  var shape = new THREE.Shape(); s.p.forEach(function(q, i){ if(i) shape.lineTo(q[0], -q[1]); else shape.moveTo(q[0], -q[1]); });
  var geo = new THREE.ExtrudeGeometry(shape, {depth: F, bevelEnabled: false}); geo.rotateX(-Math.PI / 2);
  var mats = {open: lam(T.color), none: lam(T.color), sold: lam(0xc3c8c3), under: lam(0xb4bab5), cap: lam(T.color)}, floors = {}, anyOpen = false, fmats = null;
  for(var f = 1; f <= s.hi; f++){
    var kind = f < s.lo ? 'under' : status(f, s.n);
    if(s.tf && s.tf[f]){ var oc = typeOf[s.tf[f]].color; (fmats = fmats || {})[f] = {open: lam(oc), none: lam(oc), sold: lam(0xc3c8c3), under: lam(0xb4bab5)}; }
    var m = new THREE.Mesh(geo, (fmats && fmats[f] || mats)[kind]);
    m.position.y = (s.dy || 0) + (f - 1) * F; m.castShadow = true; m.receiveShadow = true; m.userData = {stack: s, floor: f < s.lo ? null : f, kind: kind}; g.add(m); meshes.push(m); floors[f] = m; if(kind === 'open') anyOpen = true;
  }
  /* a thin roof in the type colour, so the plan view reads by unit type whatever the top storey's status */
  var cap = new THREE.Mesh(geo, mats.cap); cap.scale.y = .2 / F; cap.position.y = (s.dy || 0) + s.hi * F; cap.receiveShadow = true; cap.userData = {stack: s, floor: s.hi, kind: 'cap'}; g.add(cap); meshes.push(cap);
  var pos = [];
  for(var k = 0; k <= s.hi; k++){ var y = (k ? (s.dy || 0) : (s.g || 0)) + k * F + .02; s.p.forEach(function(q, i){ var r = s.p[(i + 1) % s.p.length]; pos.push(q[0], y, q[1], r[0], y, r[1]); }); }
  var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  var lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: .55})); g.add(lines);
  var cx = 0, cz = 0; s.p.forEach(function(q){ cx += q[0]; cz += q[1]; }); cx /= s.p.length; cz /= s.p.length;
  var lab = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), new THREE.MeshBasicMaterial({map: roofLabel(s.n), transparent: true, depthWrite: false}));
  lab.rotation.x = -Math.PI / 2; lab.position.set(cx, (s.dy || 0) + s.hi * F + .3, cz); g.add(lab);
  /* balcony facing: a flat white arrow on the ground at the balcony face */
  var rad = (s.brg - P.up) * Math.PI / 180, dir = new THREE.Vector3(Math.sin(rad), 0, -Math.cos(rad));
  var reach = -1e9, back = -1e9; s.p.forEach(function(q){ var d = (q[0] - cx) * dir.x + (q[1] - cz) * dir.z; reach = Math.max(reach, d); back = Math.max(back, -d); });
  var ash = new THREE.Shape(); [[0,-.75],[4.4,-.75],[4.4,-2],[7.6,0],[4.4,2],[4.4,.75],[0,.75]].forEach(function(q, i){ ash[i ? 'lineTo' : 'moveTo'](q[0], q[1]); });
  var ageo = new THREE.ShapeGeometry(ash); ageo.rotateX(-Math.PI / 2);
  var arrow = new THREE.Mesh(ageo, new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false}));
  arrow.userData.base = s.sure ? 1 : .55;
  arrow.add(new THREE.LineSegments(new THREE.EdgesGeometry(ageo), new THREE.LineBasicMaterial({color: 0x15201b, transparent: true, opacity: .55})));
  arrow.position.set(cx + dir.x * (reach + .6), (s.g || 0) + .45, cz + dir.z * (reach + .6)); arrow.rotation.y = Math.atan2(-dir.z, dir.x); arrow.renderOrder = 3; g.add(arrow);
  scene.add(g);
  byN[s.n] = {s: s, T: T, geo: geo, mats: mats, fmats: fmats, floors: floors, anyOpen: anyOpen, lines: lines, lab: lab, arrow: arrow, c: [cx, cz], dir: dir, reach: reach, back: back, top: (s.dy || 0) + s.hi * F};
});
solids = solids.concat(meshes);

/* ---------- labels ---------- */
var labelBox = $('labels'), tags = [];
Object.keys(blocks).forEach(function(b){
  var ss = blocks[b], x = 0, z = 0, top = 0; ss.forEach(function(s){ var r = byN[s.n]; x += r.c[0]; z += r.c[1]; top = Math.max(top, r.top); });
  var e = el('button', 'blk', 'Blk ' + b); e.type = 'button'; labelBox.appendChild(e);
  e.addEventListener('click', function(){ select({block: b}); });
  tags.push({el: e, v: new THREE.Vector3(x / ss.length, top + 5, z / ss.length)});
});
/* OCG: facility circles on the developer's site plan: hover (or tap) for what each one is */
(function(){
  var F = P.fac || []; if(!F.length) return;
  window.__ocgTest = {camera: camera, cvs: renderer.domElement, F: F};
  var tip = document.createElement('div'); tip.id = 'factip'; labelBox.parentNode.appendChild(tip);
  var cvs = renderer.domElement, v3 = new THREE.Vector3(), rc = new THREE.Raycaster(), hideT = null;
  function find(cx, cy){
    var rect = cvs.getBoundingClientRect(), best = null, bd = 15 * 15;
    F.forEach(function(f){
      v3.set(f.at[0], f.h || .3, f.at[1]).project(camera); if(v3.z > 1) return;
      var sx = (v3.x + 1) / 2 * rect.width, sy = (1 - v3.y) / 2 * rect.height, d = (sx - cx) * (sx - cx) + (sy - cy) * (sy - cy);
      if(d < bd){ bd = d; best = {f: f, x: sx, y: sy}; }
    });
    if(!best) return null;
    var o = new THREE.Vector3(best.f.at[0], (best.f.h || .3) + .3, best.f.at[1]), dir = camera.position.clone().sub(o), L = dir.length(); rc.set(o, dir.normalize()); rc.far = L;
    if(rc.intersectObjects(meshes, false).length) return null;      /* hidden behind a block */
    return best;
  }
  function show(b){
    if(!b){ tip.style.display = 'none'; cvs.style.cursor = ''; return; }
    var f = b.f; tip.innerHTML = '<b><i style="background:' + f.col + '"></i>' + (f.t ? f.t + '. ' : '') + f.name + '</b><small>' + f.grp + (f.st ? ' · ' + f.st : '') + '</small>';
    tip.style.display = 'block'; var w = tip.offsetWidth, rect = cvs.getBoundingClientRect();
    tip.style.transform = 'translate(' + Math.min(rect.width - w - 6, Math.max(6, b.x - w / 2)).toFixed(0) + 'px,' + Math.max(6, b.y - tip.offsetHeight - 14).toFixed(0) + 'px)'; cvs.style.cursor = 'help';
  }
  cvs.addEventListener('pointermove', function(e){ if(e.pointerType !== 'mouse' || e.buttons) { if(e.buttons) show(null); return; } var r = cvs.getBoundingClientRect(); show(find(e.clientX - r.left, e.clientY - r.top)); });
  cvs.addEventListener('pointerleave', function(){ show(null); });
  var down = null; cvs.addEventListener('pointerdown', function(e){ down = [e.clientX, e.clientY]; });
  cvs.addEventListener('pointerup', function(e){
    if(e.pointerType === 'mouse' || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    var r = cvs.getBoundingClientRect(), b = find(e.clientX - r.left, e.clientY - r.top); show(b); clearTimeout(hideT); if(b) hideT = setTimeout(function(){ show(null); }, 3500);
  });
  controls.addEventListener('change', function(){ if(tip.style.display === 'block' && !hideT) show(null); });
})();
/* OCG: the developer's building-distance arrows */
var distOn = innerWidth >= 760, distGrp = new THREE.Group(); scene.add(distGrp);
(P.dists || []).forEach(function(d){
  var y = 1.2, a = d.a, b = d.b, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, px = -uz, pz = ux, h = Math.min(4, L / 4), pos = [a[0], y, a[1], b[0], y, b[1]];
  [[a, 1], [b, -1]].forEach(function(e){ var q = e[0], k = e[1]; pos.push(q[0], y, q[1], q[0] + k * ux * h + px * h * .55, y, q[1] + k * uz * h + pz * h * .55, q[0], y, q[1], q[0] + k * ux * h - px * h * .55, y, q[1] + k * uz * h - pz * h * .55); });
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  var ln = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: 0xd01c1c, depthTest: false, transparent: true})); ln.renderOrder = 5; distGrp.add(ln);
  var e = el('div', 'dst', d.t); labelBox.appendChild(e); tags.push({el: e, dist: true, v: new THREE.Vector3((a[0] + b[0]) / 2, 2, (a[1] + b[1]) / 2)});
});
(P.around || []).forEach(function(a){ var e = el('div', 'nb', a.name); labelBox.appendChild(e); tags.push({el: e, v: new THREE.Vector3(a.at[0], (a.h || 1) + GND(a.at[0], a.at[1]), a.at[1])}); });
var W = 1, H = 1, tmp = new THREE.Vector3();
function placeLabels(){
  tags.forEach(function(t){
    tmp.copy(t.v).project(camera);
    var on = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 && !(t.dist && !distOn);
    t.el.style.display = on ? '' : 'none';
    if(on) t.el.style.transform = 'translate(-50%,-100%) translate(' + ((tmp.x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - tmp.y) / 2 * H - 6).toFixed(1) + 'px)';
  });
}

/* ---------- sun ---------- */
var RAD = Math.PI / 180, now = new Date();
var state = {sel: null, unit: null, types: {}, sort: 'stack', openStack: null, block: null, open: !!P.openOnly, facing: true, month: now.getMonth() + 1, min: 600, mode: 'now'};
/* sun position for Singapore time on the 21st of a month: elevation above the horizon and bearing from true north, in degrees */
function sunAt(month, min){
  var ms = Date.UTC(2026, month - 1, P.sunDay || 21, 0, min) - P.tz * 3600000, n = ms / 86400000 + 2440587.5 - 2451545;
  var L = (280.46 + .9856474 * n) % 360, g = ((357.528 + .9856003 * n) % 360) * RAD, lam_ = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, eps = (23.439 - 4e-7 * n) * RAD;
  var ra = Math.atan2(Math.cos(eps) * Math.sin(lam_), Math.cos(lam_)), dec = Math.asin(Math.sin(eps) * Math.sin(lam_));
  var gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = (gmst * 15 + P.lon) * RAD - ra, lat = P.lat * RAD;
  var alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha));
  var az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
  return {el: alt / RAD, az: ((az / RAD) % 360 + 360) % 360};
}
function sunVec(p){ var a = (p.az - P.up) * RAD, c = Math.cos(p.el * RAD); return new THREE.Vector3(c * Math.sin(a), Math.sin(p.el * RAD), -c * Math.cos(a)); }
function setSun(){
  var p = sunAt(state.month, state.min), up = p.el > .5;
  sunLight.position.copy(FOCUS).addScaledVector(sunVec({el: Math.max(p.el, 1), az: p.az}), 620);
  var k = Math.max(0, Math.min(1, p.el / 8)); sunLight.intensity = .55 * k; shade.material.opacity = .3 * k; sunLight.castShadow = up;
  $('t-out').textContent = clock(state.min);
  $('t-sun').textContent = (P.sunDay || 21) + ' ' + MON[state.month - 1] + (up ? ', sun ' + Math.round(p.el) + '° high in the ' + ptWord(p.az) : ', sun below the horizon');
  $('time').value = state.min;
  [].forEach.call(document.querySelectorAll('#months .chip'), function(c){ c.setAttribute('aria-pressed', String(+c.dataset.m === state.month)); });
  showNow();
  dirty = true;
}
/* ---------- sun inside one unit ----------
   Each type's floor plan carries its glazing lines. A line lets sun in when the sun is in front of it, clear of the other blocks, and low enough to get
   under the slab above (the balcony or ledge outside the glass) and the head of the glazing. */
var ray = new THREE.Raycaster(), sunCache = {}, HEAD = 2.7, SOFFIT = 3.3;
function orient(s){ var k = s.k || 0; return {mir: k >= 4, rot: (k % 4) * Math.PI / 2}; }
/* direction to the sun, in the co-ordinates of the brochure drawing (x right, y down) */
function sunOnPlan(s, p){
  var a = (p.az - P.up) * RAD, x = Math.sin(a), y = -Math.cos(a), o = orient(s), c = Math.cos(-o.rot), n = Math.sin(-o.rot);
  var rx = x * c - y * n, ry = x * n + y * c; return [o.mir ? -rx : rx, ry];
}
function origin(r, f, back){
  var k = back ? -1 : 1, d = back ? r.back : r.reach;
  return new THREE.Vector3(r.c[0] + k * r.dir.x * (d + .45), (r.s.dy || 0) + (f - .5) * F, r.c[1] + k * r.dir.z * (d + .45));
}
/* how far the sun reaches in through each glazing line right now: [{g, depth in metres, cos}], plus why not when nothing gets in */
function sunIn(n, f, p){
  var r = byN[n], G = (P.plans[r.s.t] || {}).glass || [], res = {list: [], max: 0, why: 'down'};
  if(p.el < 2) return res;
  var S = sunOnPlan(r.s, p), v = sunVec(p), te = Math.tan(p.el * RAD), clear = {}, faced = false, high = false, blocked = false;
  G.forEach(function(g){
    var c = S[0] * g.n[0] + S[1] * g.n[1]; if(c < .035) return; faced = true;
    var d = Math.min(HEAD * c / te, SOFFIT * c / te - g.L); if(d < .3){ high = true; return; }
    var side = g.n[1] > 0 ? 1 : 0;
    if(clear[side] == null){ ray.set(origin(r, f, side === 1), v); ray.far = 900; clear[side] = !ray.intersectObjects(solids, false).length; }
    if(!clear[side]){ blocked = true; return; }
    d = Math.min(d, g.depth || 6); res.list.push({g: g, d: d, c: c}); if(d > res.max) res.max = d;
  });
  res.S = S; res.te = te; res.why = res.list.length ? '' : blocked ? 'blocked' : high ? 'high' : 'side';
  return res;
}
/* month by month: minutes of sun inside before and after noon, first and last times, and the deepest reach */
function unitSun(n, f){
  if(RP) return rpYear(n, f);
  var k = key(f, n); if(sunCache[k]) return sunCache[k];
  scene.updateMatrixWorld();      /* the rays need every block in its final position, including before the first frame */
  var out = [];
  for(var m = 1; m <= 12; m++){
    var am = 0, pm = 0, first = null, last = null, deep = 0;
    for(var t = 390; t <= 1170; t += 10){
      var q = sunIn(n, f, sunAt(m, t)); if(!q.list.length) continue;
      if(t < 720) am += 10; else pm += 10; if(first == null) first = t; last = t + 10; if(q.max > deep) deep = q.max;
    }
    out.push({am: am, pm: pm, first: first, last: last, deep: deep});
  }
  return (sunCache[k] = out);
}
/* the floor plan, turned and mirrored to sit as the unit does on site, with the sunlit floor painted in */
var planImg = {};
function drawPlan(){
  if(state.sel == null || !state.unit) return;
  if(RP) return rpPaint();
  var cv = $('plan'), r = byN[state.sel], T = P.plans[r.s.t]; if(!T) return;
  var cw = cv.clientWidth, ch = cv.clientHeight; if(!cw) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2); if(cv.width !== Math.round(cw * dpr)){ cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  var g = cv.getContext('2d'), o = orient(r.s), quarter = Math.round(o.rot / (Math.PI / 2)) % 2 === 1, bw = quarter ? T.h : T.w, bh = quarter ? T.w : T.h;
  var pad_ = 15, sc = Math.min((cw - 2 * pad_) / bw, (ch - 2 * pad_) / bh), p = sunAt(state.month, state.min), q = sunIn(state.sel, state.unit, p);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, cw, ch);
  function toPlan(){ g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(cw / 2, ch / 2); g.scale(sc, sc); g.rotate(o.rot); if(o.mir) g.scale(-1, 1); g.translate(-T.w / 2, -T.h / 2); }
  function pt(x, y){ x -= T.w / 2; y -= T.h / 2; if(o.mir) x = -x; var c = Math.cos(o.rot), n = Math.sin(o.rot); return [cw / 2 + sc * (x * c - y * n), ch / 2 + sc * (x * n + y * c)]; }
  function env(){ g.beginPath(); T.env.forEach(function(e, i){ g[i ? 'lineTo' : 'moveTo'](e[0], e[1]); }); g.closePath(); }
  toPlan(); env(); g.fillStyle = '#ffffff'; g.fill();
  /* sunlit floor: each lit glazing line swept along the sun's rays, kept inside the unit */
  g.save(); env(); g.clip(); g.fillStyle = 'rgba(255,190,20,.62)';
  q.list.forEach(function(h){
    var a = h.g.a, b = h.g.b, k = h.d / h.c * T.pm, vx = -q.S[0] * k, vy = -q.S[1] * k;
    /* the light stays in the room behind this window */
    g.save(); if(h.g.room){ g.beginPath(); g.rect(h.g.room[0], h.g.room[1], h.g.room[2] - h.g.room[0], h.g.room[3] - h.g.room[1]); g.clip(); }
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0] + vx, b[1] + vy); g.lineTo(a[0] + vx, a[1] + vy); g.closePath(); g.fill(); g.restore();
    if(h.g.door){     /* the balcony floor outside the door */
      var L = h.g.L * T.pm, e = Math.min(h.g.L, SOFFIT * h.c / q.te) / h.c * T.pm, ox = h.g.n[0] * L, oy = h.g.n[1] * L, wx = -q.S[0] * e, wy = -q.S[1] * e;
      g.beginPath(); g.moveTo(a[0] + ox, a[1] + oy); g.lineTo(b[0] + ox, b[1] + oy); g.lineTo(b[0] + ox + wx, b[1] + oy + wy); g.lineTo(a[0] + ox + wx, a[1] + oy + wy); g.closePath(); g.fill();
    }
  });
  g.restore();
  var im = planImg[r.s.t];
  if(!im){ im = planImg[r.s.t] = new Image(); im.onload = drawPlan; im.src = T.img; }
  if(im.complete && im.naturalWidth) g.drawImage(im, 0, 0, T.w, T.h);
  /* glazing: lit lines in amber, the rest in blue */
  g.lineCap = 'round';
  T.glass.forEach(function(gl){
    var lit = q.list.some(function(h){ return h.g === gl; });
    g.strokeStyle = lit ? '#e08a00' : '#3f8fd6'; g.lineWidth = 3.2 / sc; g.beginPath(); g.moveTo(gl.a[0], gl.a[1]); g.lineTo(gl.b[0], gl.b[1]); g.stroke();
  });
  /* room names, upright */
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
  var fs = Math.max(7, Math.min(10.5, sc * 13)); g.font = '600 ' + fs + 'px "Bricolage Grotesque",system-ui,sans-serif';
  T.labels.forEach(function(l){
    var c = pt(l[1], l[2]), rows = l[0].split('\n');
    rows.forEach(function(tx, i){
      var y = c[1] + (i - (rows.length - 1) / 2) * fs * 1.05, name = tx.charAt(0) + tx.slice(1).toLowerCase(); if(name.length <= 2) name = tx;
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(name, c[0], y); g.fillStyle = '#39463f'; g.fillText(name, c[0], y);
    });
  });
  /* north mark and the sun's position around the plan */
  var a0 = -P.up * RAD, nx = cw - 17, ny = 19; g.save(); g.translate(nx, ny); g.rotate(a0);
  g.fillStyle = '#7a4c1f'; g.beginPath(); g.moveTo(0, -11); g.lineTo(4.5, 3); g.lineTo(0, .5); g.lineTo(-4.5, 3); g.closePath(); g.fill(); g.restore();
  g.fillStyle = '#39463f'; g.font = '700 10px "Bricolage Grotesque",system-ui,sans-serif'; g.fillText('N', nx, ny + 12);
  if(p.el >= 2){
    var sa = (p.az - P.up) * RAD, ux = Math.sin(sa), uy = -Math.cos(sa), rx = cw / 2 - 15, ry = ch / 2 - 15, kk = 1 / Math.max(Math.abs(ux) / rx, Math.abs(uy) / ry), sx = cw / 2 + ux * kk, sy = ch / 2 + uy * kk;
    g.strokeStyle = 'rgba(224,138,0,.75)'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(sx - ux * 13, sy - uy * 13); g.lineTo(sx - ux * 42, sy - uy * 42); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#f5a800'; g.beginPath(); g.arc(sx, sy, 7, 0, 2 * Math.PI); g.fill();
    for(var i = 0; i < 8; i++){ var th = i * Math.PI / 4; g.beginPath(); g.moveTo(sx + Math.cos(th) * 9, sy + Math.sin(th) * 9); g.lineTo(sx + Math.cos(th) * 12, sy + Math.sin(th) * 12); g.strokeStyle = '#f5a800'; g.lineWidth = 1.6; g.stroke(); }
  }
  return q;
}
/* ---------- raster floor plans (used when the project carries P.tr) ----------
   Each plan is a small picture whose red channel says what every 4 cm of the unit is (indoor floor, balcony, ledge, wall, glass) and whose
   green channel names the room. For one sun position every floor cell looks back towards the sun: a wall stops it, glass lets it through
   only between the sill and the head of that pane, and the slab above cuts off anything too steep. Other blocks are tested on the site plan. */
var RP = P.tr || null, rpNowS = null;
var RPK = {HEAD: 2.6, SILL_S: 1.0, HEAD_S: 2.3, COVER: 2.9, EYE: 1.3, STRIDE: 2, OUT: 0, INDOOR: 1, BALC: 2, WALL: 4, GLAZ0: 5};
var rpObs = [], rpJobs = {}, rpLc = document.createElement('canvas'), rpOff = document.createElement('canvas'), rpBits = document.createElement('canvas');
if(RP){
  var rpAdd = function(o){
    var xs = o.poly.map(function(p){ return p[0]; }), ys = o.poly.map(function(p){ return p[1]; });
    o.cx = (Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2; o.cy = (Math.min.apply(0, ys) + Math.max.apply(0, ys)) / 2;
    var r = 0; o.poly.forEach(function(p){ r = Math.max(r, Math.hypot(p[0] - o.cx, p[1] - o.cy)); }); o.r = r; if(!o.tr) o.top += GND(o.cx, o.cy); rpObs.push(o);
  };
  P.stacks.forEach(function(s){ rpAdd({tr: 1, n: s.n, b: s.b, name: 'Block ' + s.b, top: s.y1 + (s.g || 0), poly: s.p}); });
  RP.neigh.forEach(function(n){ n.polys.forEach(function(p){ rpAdd({tr: 0, name: n.name, top: n.h, poly: p}); }); });
}
function rpRayHit(o, ox, oy, dx, dy){
  var vx = o.cx - ox, vy = o.cy - oy;
  if(vx * dx + vy * dy < -o.r) return -1;
  if(Math.abs(vx * dy - vy * dx) > o.r) return -1;
  var p = o.poly, n = p.length, tmin = 1e9, cross = 0;
  for(var i = 0; i < n; i++){
    var a = p[i], b = p[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
    if(den > -1e-9 && den < 1e-9) continue;
    var wx = a[0] - ox, wy = a[1] - oy, t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
    if(u >= 0 && u < 1 && t > 0){ cross++; if(t < tmin) tmin = t; }
  }
  if(!cross) return -1;
  if(cross % 2) return -2;
  return tmin;
}
/* 0 when open to the sun, else 1 + index of the first building in the way */
function rpBlock(S, wx, wy, z0, az, tan){
  var b = (az - P.up) * RAD, dx = Math.sin(b), dy = -Math.cos(b);
  for(var i = 0; i < rpObs.length; i++){
    var o = rpObs[i];
    if(o.tr && o.n === S.n) continue;
    var t = rpRayHit(o, wx, wy, dx, dy);
    if(t < 0) continue;
    if(o.tr && o.b === S.b && t < .6) continue;
    if(z0 + t * tan < o.top) return i + 1;
  }
  return 0;
}
function rpWorld(S, px, py){
  var qx = px / RP.R - S.pcx, qy = py / RP.R - S.pcy; if(S.mir) qx = -qx;
  var a = S.ang * RAD, ca = Math.cos(a), sa = Math.sin(a);
  return [S.wx + qx * ca - qy * sa, S.wy + qx * sa + qy * ca];
}
/* unit vector, in plan pixels, pointing at the sun */
function rpDir(S, az){
  var b = (az - P.up) * RAD, bx = Math.sin(b), by = -Math.cos(b), a = S.ang * RAD, ca = Math.cos(a), sa = Math.sin(a);
  var x = bx * ca + by * sa, y = -bx * sa + by * ca; if(S.mir) x = -x;
  return [x, y];
}
function rpUp(S){ return (((S.ang + P.up) % 360) + 360) % 360; }      /* bearing the top of the drawn plan points to */
function rpLoad(key, cb){
  var Q = RP.plans[key], K = RPK;
  if(Q.cls){ cb(Q); return; }
  if(Q.wait){ Q.wait.push(cb); return; }
  Q.wait = [cb];
  var im = new Image();
  im.onload = function(){
    var c = document.createElement('canvas'); c.width = Q.W; c.height = Q.H;
    var x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0);
    var d = x.getImageData(0, 0, Q.W, Q.H).data, n = Q.W * Q.H, i;
    var cls = new Uint8Array(n), room = new Uint8Array(n);
    for(i = 0; i < n; i++){ cls[i] = d[4 * i]; room[i] = d[4 * i + 1]; }
    var cx = [], cy = [], cr = [];
    for(var y = 0; y < Q.H; y += K.STRIDE) for(var xx = 0; xx < Q.W; xx += K.STRIDE){
      var v = cls[y * Q.W + xx];
      if(v === K.INDOOR){ cx.push(xx); cy.push(y); cr.push(room[y * Q.W + xx]); }
      else if(v === K.BALC){ cx.push(xx); cy.push(y); cr.push(255); }
    }
    Q.cx = Uint16Array.from(cx); Q.cy = Uint16Array.from(cy); Q.cr = Uint8Array.from(cr); Q.n = cx.length;
    Q.sill = new Float32Array(Q.samples.length); Q.head = new Float32Array(Q.samples.length);
    Q.samples.forEach(function(sm, j){ Q.sill[j] = sm[2] ? K.SILL_S : 0; Q.head[j] = sm[2] ? K.HEAD_S : K.HEAD; });
    /* doors are taken as shut: light from a window stays in that window's room. Living, dining, kitchen and the
       unnamed floor between them count as one open space. */
    Q.open = new Uint8Array(256); Q.open[0] = 1; Q.rooms.forEach(function(r, j){ if(/living|dining|kitchen|foyer|hall|corridor|passage/i.test(r[0]) && !/lift/i.test(r[0])) Q.open[j + 1] = 1; });
    Q.sroom = Uint8Array.from(Q.samples.map(function(sm){ return sm[3] || 0; }));
    Q.ow = Math.ceil(Q.W / K.STRIDE); Q.oh = Math.ceil(Q.H / K.STRIDE);
    Q.path = {}; ['wf', 'ws', 'm', 't', 'a'].forEach(function(k){ Q.path[k] = new Path2D(Q.paths[k]); });
    var ed = [];      /* every wall edge, for casting straight shadow edges */
    [Q.paths.wf, Q.paths.ws].forEach(function(str){
      var re = /([MLCZ])([^MLCZ]*)/g, m, cx0 = 0, cy0 = 0, sx0 = 0, sy0 = 0;
      while((m = re.exec(str))){
        var nums = m[2].trim().split(/[ ,]+/).map(Number), ch = m[1];
        if(ch === 'M'){ cx0 = sx0 = nums[0]; cy0 = sy0 = nums[1]; }
        else if(ch === 'L'){ ed.push(cx0, cy0, nums[0], nums[1]); cx0 = nums[0]; cy0 = nums[1]; }
        else if(ch === 'C'){ ed.push(cx0, cy0, nums[4], nums[5]); cx0 = nums[4]; cy0 = nums[5]; }
        else if(ch === 'Z'){ if(cx0 !== sx0 || cy0 !== sy0) ed.push(cx0, cy0, sx0, sy0); cx0 = sx0; cy0 = sy0; }
      }
    });
    Q.edges = Float32Array.from(ed);
    Q.gzs = Q.gz.map(function(g){ var mx = (g[0] + g[2]) / 2, my = (g[1] + g[3]) / 2, b = 0, bd = 1e9; Q.samples.forEach(function(sm, j){ var dd = (sm[0] - mx) * (sm[0] - mx) + (sm[1] - my) * (sm[1] - my); if(dd < bd){ bd = dd; b = j; } }); return b; });
    var mc = document.createElement('canvas'); mc.width = Q.W; mc.height = Q.H;      /* floor mask, to trim the sun layer to the floor */
    var mx2 = mc.getContext('2d'), mi = mx2.createImageData(Q.W, Q.H);
    for(i = 0; i < n; i++){ if(cls[i] === K.INDOOR || cls[i] === K.BALC) mi.data[4 * i + 3] = 255; }
    mx2.putImageData(mi, 0, 0); Q.mask = mc;
    /* the floor itself, drawn once: white indoors, tinted on the balcony */
    var fc = document.createElement('canvas'); fc.width = Q.ow; fc.height = Q.oh; var fx = fc.getContext('2d'), fi = fx.createImageData(Q.ow, Q.oh);
    for(i = 0; i < Q.n; i++){ var o = 4 * ((Q.cy[i] / K.STRIDE) * Q.ow + Q.cx[i] / K.STRIDE), bal = Q.cr[i] === 255; fi.data[o] = bal ? 231 : 255; fi.data[o + 1] = bal ? 239 : 255; fi.data[o + 2] = bal ? 230 : 255; fi.data[o + 3] = 255; }
    fx.putImageData(fi, 0, 0); Q.floor = fc;
    Q.cls = cls; var w = Q.wait; Q.wait = null; w.forEach(function(f){ f(Q); });
  };
  im.onerror = function(){ var w = Q.wait; Q.wait = null; w.forEach(function(f){ f(null); }); };
  im.src = 'data:image/png;base64,' + Q.png;
}
/* one sun position: which floor cells are in direct sun, bit-packed */
function rpMarch(Q, dx, dy, tan, blk){
  var K = RPK, W = Q.W, H = Q.H, cls = Q.cls, cx = Q.cx, cy = Q.cy, n = Q.n, sill = Q.sill, head = Q.head, cr = Q.cr, open = Q.open, sroom = Q.sroom;
  var bits = new Uint8Array((n + 7) >> 3), dz = tan / RP.R;
  for(var i = 0; i < n; i++){
    var x = cx[i] + .5, y = cy[i] + .5, z = 0, s = -1, ok = 1;
    for(;;){
      x += dx; y += dy; z += dz;
      if(x < 0 || y < 0 || x >= W || y >= H) break;
      var v = cls[(y | 0) * W + (x | 0)];
      if(v === K.WALL){ ok = 0; break; }
      if(v >= K.GLAZ0){ var q = v - K.GLAZ0; if(z < sill[q] || z > head[q]){ ok = 0; break; } s = q; }
      else if(v !== K.OUT && z >= K.COVER){ ok = 0; break; }
    }
    if(ok && s >= 0 && cr[i] !== 255){ var wr = sroom[s], rr = cr[i]; if(wr && rr !== wr && !(open[wr] && open[rr])) ok = 0; }
    if(ok && !blk[s + 1]) bits[i >> 3] |= 1 << (i & 7);
  }
  return bits;
}
/* one sun position for one unit: lit cells, what blocks each pane, lit indoor area and the rooms it falls in */
function rpSlice(S, Q, f, p, wp){
  var o = {p: p, bits: null, who: null, area: 0, balc: 0, rooms: {}};
  if(p.el <= 1) return o;
  var K = RPK, z0 = (S.dy || 0) + (f - 1) * F + K.EYE, tan = Math.tan(p.el * RAD), d = rpDir(S, p.az), ns = Q.samples.length;
  var who = new Uint16Array(ns + 1), blk = new Uint8Array(ns + 1);
  for(var k = 0; k <= ns; k++){ who[k] = rpBlock(S, wp[k][0], wp[k][1], z0, p.az, tan); blk[k] = who[k] ? 1 : 0; }
  o.bits = rpMarch(Q, d[0], d[1], tan, blk); o.who = who; o.d = d; o.tan = tan;
  var cell = K.STRIDE / RP.R; cell *= cell;
  for(var i = 0; i < Q.n; i++) if(o.bits[i >> 3] & (1 << (i & 7))){ if(Q.cr[i] === 255) o.balc += cell; else { o.area += cell; o.rooms[Q.cr[i]] = (o.rooms[Q.cr[i]] || 0) + cell; } }
  return o;
}
function rpPoints(S, Q){ var wp = [rpWorld(S, Q.bc[0], Q.bc[1])]; Q.samples.forEach(function(sm){ wp.push(rpWorld(S, sm[0], sm[1])); }); return wp; }
/* one month: minutes with direct sun on the indoor floor, before and after noon */
function rpMonth(S, Q, f, m){
  var wp = rpPoints(S, Q), am = 0, pm = 0, first = null, last = null, tot = new Uint16Array(Q.n), mor = new Uint16Array(Q.n);
  for(var t = 390; t <= 1170; t += 10){
    var o = rpSlice(S, Q, f, sunAt(m, t), wp); if(!o.bits) continue;
    var bits = o.bits, early = t < 720; for(var i = 0; i < Q.n; i++) if(bits[i >> 3] & (1 << (i & 7))){ tot[i] += 10; if(early) mor[i] += 10; }
    if(o.area < .15) continue;
    if(early) am += 10; else pm += 10; if(first == null) first = t; last = t + 10;
  }
  return {am: am, pm: pm, first: first, last: last, tot: tot, mor: mor};
}
/* colour for m minutes of direct sun, am of them before noon: depth is the hours, hue is when they fall
   (blue morning, yellow to red afternoon, green where a spot gets both) */
var HEAT = {m: ['e4f1fc','bcdcf7','8cc2ef','559fe0','2c78c4','184f94'], g: ['e3f4df','c0e6b8','95d08c','62b35b','3b9140','226b2c'], h: ['fff0b8','ffdb70','ffbb3a','fb9226','e9611c','b83318']}, HSTOP = [10, 60, 120, 180, 240, 360];
Object.keys(HEAT).forEach(function(k){ HEAT[k] = HEAT[k].map(function(h){ return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }); });
function rampAt(st, m){
  if(m <= HSTOP[0]) return st[0];
  for(var i = 1; i < HSTOP.length; i++) if(m <= HSTOP[i]){ var f = (m - HSTOP[i - 1]) / (HSTOP[i] - HSTOP[i - 1]), a = st[i - 1], b = st[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  return st[5];
}
function heatCol(m, am){
  if(m < 5) return null;
  var p = 1 - Math.max(0, Math.min(1, (am || 0) / m)), A = p < .5 ? HEAT.m : HEAT.g, B = p < .5 ? HEAT.g : HEAT.h, f = p < .5 ? p * 2 : (p - .5) * 2;
  f = f < .2 ? 0 : (f > .8 ? 1 : (f - .2) / .6);
  var a = rampAt(A, m), b = rampAt(B, m); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
/* minutes of sun on every floor cell for the day or the year shown, or null while it is still being worked out */
function rpHeat(){
  var J = rpJobs[key(state.unit, state.sel)]; if(!J) return null;
  if(state.mode === 'day'){ var d = J.data[state.month - 1]; return d ? {tot: d.tot, mor: d.mor} : null; }
  for(var qi = 0; qi < 12; qi++) if(!J.data[qi]) return null;
  if(!J.year){ var n = J.data[0].tot.length, t = new Float32Array(n), a = new Float32Array(n); J.data.forEach(function(d){ for(var i = 0; i < n; i++){ t[i] += d.tot[i] / 12; a[i] += d.mor[i] / 12; } }); J.year = {tot: t, mor: a}; }
  return J.year;
}
/* the year for one unit: this month at once, the other eleven in the background */
function rpYear(n, f){
  var k = key(f, n), J = rpJobs[k]; if(!J) J = rpJobs[k] = {data: new Array(12), busy: false};
  var S = byN[n].s, Q = RP.plans[S.plan];
  if(!Q.cls){ rpLoad(S.plan, function(){ if(state.sel === n && state.unit === f) showSun(); }); return J.data; }
  if(!J.data[state.month - 1]) J.data[state.month - 1] = rpMonth(S, Q, f, state.month);
  if(!J.busy && !J.done){
    J.busy = true;
    var next = function(){
      var m = -1; for(var i = 0; i < 12; i++) if(!J.data[i]){ m = i; break; }
      var here = state.sel === n && state.unit === f;
      if(m < 0 || !here){ J.busy = false; J.done = m < 0; if(m < 0 && here) showSun(); return; }
      J.data[m] = rpMonth(S, Q, f, m + 1); if(state.mode === 'year') $('sun-now').textContent = 'Working it out… ' + (m + 1) + ' of 12 months'; setTimeout(next, 0);
    };
    setTimeout(next, 30);
  }
  return J.data;
}
function rpCurrent(){
  var S = byN[state.sel].s, Q = RP.plans[S.plan]; if(!Q || !Q.cls) return null;
  var k = key(state.unit, state.sel) + '/' + state.month + '/' + state.min;
  if(!rpNowS || rpNowS.k !== k) rpNowS = {k: k, S: S, Q: Q, o: rpSlice(S, Q, state.unit, sunAt(state.month, state.min), rpPoints(S, Q))};
  return rpNowS;
}
function rpNow(){
  var c = rpCurrent(); rpPaint(); if(!c){ $('sun-now').textContent = 'Loading the floor plan…'; return; }
  if(state.mode !== 'now'){
    var hm = rpHeat(), cell = RPK.STRIDE / RP.R, lit = 0, top = 0; cell *= cell;
    if(!hm){ $('sun-now').textContent = 'Working it out…'; return; }
    for(var i = 0; i < c.Q.n; i++) if(c.Q.cr[i] !== 255 && hm.tot[i] >= 10){ lit += cell; if(hm.tot[i] >= 120) top += cell; }
    $('sun-now').textContent = (state.mode === 'day' ? 'Whole day, 21 ' + MON[state.month - 1] + ': ' : 'Whole year, average day: ') + (lit >= .15 ? 'direct sun touches about ' + (lit < 10 ? lit.toFixed(1) : Math.round(lit)) + ' sq m of indoor floor; about ' + (top < 10 ? top.toFixed(1) : Math.round(top)) + ' sq m gets 2 hours or more.' : 'no direct sun on the indoor floor.');
    return;
  }
  var o = c.o, p = o.p, Q = c.Q, txt = p.el >= 2 ? 'Sun ' + Math.round(p.el) + '° high in the ' + ptWord(p.az) + '. ' : '';
  if(o.area >= .15){
    var names = Object.keys(o.rooms).filter(function(id){ return o.rooms[id] >= .15 && Q.rooms[id - 1]; }).sort(function(a, b){ return o.rooms[b] - o.rooms[a]; }).map(function(id){ return Q.rooms[id - 1][0]; });
    var uniq = []; names.forEach(function(nm){ if(uniq.indexOf(nm) < 0) uniq.push(nm); });
    txt += 'Direct sun on about ' + (o.area < 10 ? o.area.toFixed(1) : Math.round(o.area)) + ' sq m of floor' + (uniq.length ? ': ' + uniq.slice(0, 4).join(', ') : '') + '.';
  } else {
    var why = 'the sun is below the horizon';
    if(p.el > 1){
      var faced = false, clear = false; Q.gz.forEach(function(g, i){ if(g[5] * o.d[0] + g[6] * o.d[1] > .02){ faced = true; if(!o.who[Q.gzs[i] + 1]) clear = true; } });
      why = !faced ? 'the sun is on the other side of the home' : !clear ? (function(){ var w = 0; Q.gz.forEach(function(g, i){ if(!w && g[5] * o.d[0] + g[6] * o.d[1] > .02) w = o.who[Q.gzs[i] + 1]; }); return (w && rpObs[w - 1] ? rpObs[w - 1].name : 'a neighbouring block') + ' is in the way'; })() : 'the sun is too high to get past the balcony and ledges';
    }
    txt += 'No direct sun inside: ' + why + '.' + (o.balc >= .3 ? ' The balcony has sun.' : '');
  }
  $('sun-now').textContent = txt;
}
function rpPaint(){
  var cv = $('plan'), c = rpCurrent(), cw = cv.clientWidth, ch = cv.clientHeight; if(!cw) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2.5); if(cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)){ cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  var g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, cv.width, cv.height);
  if(!c) return;
  var S = c.S, Q = c.Q, o = c.o, K = RPK, bb = Q.bb, bw = bb[2] - bb[0], bh = bb[3] - bb[1], cxp = (bb[0] + bb[2]) / 2, cyp = (bb[1] + bb[3]) / 2;
  var sc = Math.min((cw - 34) / bw, (ch - 34) / bh), ox = cw / 2, oy = ch / 2;
  function T(x){ x.setTransform(dpr, 0, 0, dpr, 0, 0); x.translate(ox, oy); x.scale(S.mir ? -sc : sc, sc); x.translate(-cxp, -cyp); }
  function toScreen(x, y){ return [ox + (x - cxp) * (S.mir ? -1 : 1) * sc, oy + (y - cyp) * sc]; }
  T(g); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(Q.floor, 0, 0, Q.ow, Q.oh, -K.STRIDE / 2 + .5, -K.STRIDE / 2 + .5, Q.ow * K.STRIDE, Q.oh * K.STRIDE);
  if(state.mode !== 'now'){
    var hm = rpHeat();
    if(hm){
      var hc = rpOff; hc.width = Q.ow; hc.height = Q.oh; var hx = hc.getContext('2d'), hi = hx.createImageData(Q.ow, Q.oh);
      for(var ci = 0; ci < Q.n; ci++){ var col = heatCol(hm.tot[ci], hm.mor[ci]); if(!col) continue; var po = 4 * ((Q.cy[ci] / K.STRIDE) * Q.ow + Q.cx[ci] / K.STRIDE); hi.data[po] = col[0]; hi.data[po + 1] = col[1]; hi.data[po + 2] = col[2]; hi.data[po + 3] = 255; }
      hx.putImageData(hi, 0, 0); g.drawImage(hc, 0, 0, Q.ow, Q.oh, -K.STRIDE / 2 + .5, -K.STRIDE / 2 + .5, Q.ow * K.STRIDE, Q.oh * K.STRIDE);
    }
  } else if(o.who && o.p.el > 1){
    /* light through each pane that faces the sun and is clear of other buildings, then every wall edge and the slab above take their shade out */
    var lc = rpLc, lx = lc.getContext('2d'); if(lc.width !== cv.width || lc.height !== cv.height){ lc.width = cv.width; lc.height = cv.height; }
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, lc.width, lc.height);
    var dx = o.d[0], dy = o.d[1], tan = o.tan, PX = 1 / RP.R, FAR = 2200;
    T(lx); lx.fillStyle = state.min < 720 ? 'rgba(63,143,214,.72)' : 'rgba(255,196,30,.85)';
    Q.gz.forEach(function(q, i){
      if(q[5] * dx + q[6] * dy <= .02) return;
      if(o.who[Q.gzs[i] + 1]) return;
      var s0 = (q[4] ? K.SILL_S : 0) / tan / PX, h0 = (q[4] ? K.HEAD_S : K.HEAD) / tan / PX;
      lx.beginPath(); lx.moveTo(q[0] - dx * s0, q[1] - dy * s0); lx.lineTo(q[2] - dx * s0, q[3] - dy * s0); lx.lineTo(q[2] - dx * h0, q[3] - dy * h0); lx.lineTo(q[0] - dx * h0, q[1] - dy * h0); lx.closePath(); lx.fill();
    });
    if(!o.who[0]) Q.bz.forEach(function(poly){ lx.beginPath(); poly.forEach(function(q, k){ k ? lx.lineTo(q[0], q[1]) : lx.moveTo(q[0], q[1]); }); lx.closePath(); lx.fill(); });
    lx.globalCompositeOperation = 'destination-out'; lx.fillStyle = '#000';
    var vx = -dx * FAR, vy = -dy * FAR, e = Q.edges;
    var strips = function(get, n, ox2, oy2){
      lx.beginPath();
      for(var k = 0; k < n; k++){
        var q = get(k), ax = q[0] + ox2, ay = q[1] + oy2, bx = q[2] + ox2, by = q[3] + oy2;
        if((bx - ax) * vy - (by - ay) * vx < 0){ var t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; }
        lx.moveTo(ax, ay); lx.lineTo(bx, by); lx.lineTo(bx + vx, by + vy); lx.lineTo(ax + vx, ay + vy); lx.closePath();
      }
      lx.fill();
    };
    strips(function(k){ return [e[4 * k], e[4 * k + 1], e[4 * k + 2], e[4 * k + 3]]; }, e.length / 4, 0, 0);
    var L = K.COVER / tan / PX, sx = -dx * L, sy = -dy * L;
    Q.cv.forEach(function(poly){
      lx.beginPath(); poly.forEach(function(q, k){ k ? lx.lineTo(q[0] + sx, q[1] + sy) : lx.moveTo(q[0] + sx, q[1] + sy); }); lx.closePath(); lx.fill();
      strips(function(k){ var a = poly[k], b = poly[(k + 1) % poly.length]; return [a[0], a[1], b[0], b[1]]; }, poly.length, sx, sy);
    });
    lx.globalCompositeOperation = 'destination-in'; lx.imageSmoothingEnabled = true; lx.drawImage(Q.mask, 0, 0);
    /* keep the drawn light to the cells worked out as sunlit, so nothing shows past a wall or a shut door */
    var bcv = rpBits, bw2 = Q.ow, bh2 = Q.oh; bcv.width = bw2; bcv.height = bh2; var bx2 = bcv.getContext('2d'), bi = bx2.createImageData(bw2, bh2), bd = bi.data, ST = K.STRIDE;
    for(var li = 0; li < Q.n; li++) if(o.bits[li >> 3] & (1 << (li & 7))){ var gx = Q.cx[li] / ST, gy = Q.cy[li] / ST; for(var ay2 = -1; ay2 <= 1; ay2++) for(var ax2 = -1; ax2 <= 1; ax2++){ var px2 = gx + ax2, py2 = gy + ay2; if(px2 >= 0 && py2 >= 0 && px2 < bw2 && py2 < bh2) bd[4 * (py2 * bw2 + px2) + 3] = 255; } }
    bx2.putImageData(bi, 0, 0); lx.drawImage(bcv, 0, 0, bw2, bh2, -ST / 2 + .5, -ST / 2 + .5, bw2 * ST, bh2 * ST);
    lx.globalCompositeOperation = 'source-over';
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lc, 0, 0); T(g);
  }
  var hair = 1 / (sc * dpr);
  g.lineJoin = 'miter'; g.lineCap = 'butt';
  g.strokeStyle = '#8b978f'; g.lineWidth = Math.max(.12, hair * .8); g.stroke(Q.path.t);
  g.strokeStyle = '#44524a'; g.lineWidth = Math.max(.3, hair); g.stroke(Q.path.m);
  g.fillStyle = '#15201b'; g.fill(Q.path.wf);
  g.strokeStyle = '#15201b'; g.lineWidth = Math.max(.9, hair * 1.4); g.stroke(Q.path.ws);
  g.strokeStyle = '#2f7fb8'; g.lineWidth = Math.max(1.6, hair * 2.4); g.beginPath(); Q.gz.forEach(function(q){ g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); }); g.stroke();
  /* room names, upright */
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
  var fs = Math.max(7.5, Math.min(11, sc * 9)); g.font = '600 ' + fs + 'px "Bricolage Grotesque",system-ui,sans-serif';
  Q.rooms.forEach(function(r){
    if(r[0].indexOf('Lift (') === 0) return;
    var pt = toScreen(r[1], r[2]), words = r[0].split(' '), rows = words.length > 2 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [r[0]];
    if(words.length === 2 && r[0].length > 9) rows = words;
    rows.forEach(function(tx, i){ var y = pt[1] + (i - (rows.length - 1) / 2) * fs * 1.05; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(tx, pt[0], y); g.fillStyle = '#39463f'; g.fillText(tx, pt[0], y); });
  });
  /* north mark and the sun's position around the plan */
  var U = rpUp(S), a0 = -U * RAD, nx = cw - 17, ny = 19; g.save(); g.translate(nx, ny); g.rotate(a0);
  g.fillStyle = '#7a4c1f'; g.beginPath(); g.moveTo(0, -11); g.lineTo(4.5, 3); g.lineTo(0, .5); g.lineTo(-4.5, 3); g.closePath(); g.fill(); g.restore();
  g.fillStyle = '#39463f'; g.font = '700 10px "Bricolage Grotesque",system-ui,sans-serif'; g.fillText('N', nx + Math.sin(a0) * -1 * 0, ny + 14);
  if(o.p.el >= 2 && state.mode === 'now'){
    var sa = (o.p.az - U) * RAD, ux = Math.sin(sa), uy = -Math.cos(sa), rx = cw / 2 - 13, ry = ch / 2 - 13, kk = 1 / Math.max(Math.abs(ux) / rx, Math.abs(uy) / ry), sx2 = cw / 2 + ux * kk, sy2 = ch / 2 + uy * kk;
    g.fillStyle = '#f5a800'; g.beginPath(); g.arc(sx2, sy2, 7, 0, 2 * Math.PI); g.fill();
    for(var i = 0; i < 8; i++){ var th = i * Math.PI / 4; g.beginPath(); g.moveTo(sx2 + Math.cos(th) * 9, sy2 + Math.sin(th) * 9); g.lineTo(sx2 + Math.cos(th) * 12, sy2 + Math.sin(th) * 12); g.strokeStyle = '#f5a800'; g.lineWidth = 1.6; g.stroke(); }
  }
}
function listMonths(ix){     /* [3,4,5,6,7] -> "Apr to Aug" */
  if(!ix.length) return ''; if(ix.length === 12) return 'every month';
  var start = 0; for(var i = 0; i < 12; i++){ if(ix.indexOf(i) >= 0 && ix.indexOf((i + 11) % 12) < 0){ start = i; break; } }
  var runs = [], cur = null; for(var j = 0; j < 12; j++){ var m = (start + j) % 12; if(ix.indexOf(m) >= 0){ if(cur) cur[1] = m; else runs.push(cur = [m, m]); } else cur = null; }
  return runs.map(function(q){ return q[0] === q[1] ? MON[q[0]] : MON[q[0]] + ' to ' + MON[q[1]]; }).join(', ');
}
var WHY = {down: 'the sun is below the horizon', high: 'the sun is too high to get past the balcony and ledges', blocked: 'a neighbouring block is in the way', side: 'the sun is on the other side of the home'};
function showNow(){      /* the line and the plan that follow the time slider */
  if(state.sel == null || !state.unit) return;
  if(RP){ rpNow(); return; }
  var p = sunAt(state.month, state.min), q = drawPlan() || sunIn(state.sel, state.unit, p), front = 0, back = 0;
  q.list.forEach(function(h){ if(h.g.n[1] > 0) back = Math.max(back, h.d); else front = Math.max(front, h.d); });
  var bits = []; if(front) bits.push('about ' + front.toFixed(1) + ' m in on the balcony side'); if(back) bits.push('about ' + back.toFixed(1) + ' m in on the rear side');
  $('sun-now').textContent = (p.el >= 2 ? 'Sun ' + Math.round(p.el) + '° high in the ' + ptWord(p.az) + '. ' : '') + (bits.length ? 'It reaches ' + bits.join(' and ') + '.' : 'No direct sun inside: ' + WHY[q.why] + '.');
}
function showSun(){
  var n = state.sel, f = state.unit, data = unitSun(n, f), d = data[state.month - 1] || {am: 0, pm: 0, wait: 1}, tot = d.am + d.pm;
  var strip = $('sun-strip'); strip.textContent = '';
  data.forEach(function(q, i){
    q = q || {am: 0, pm: 0};
    var b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(i + 1 === state.month));
    b.setAttribute('aria-label', MON[i] + ': ' + span(q.am) + ' morning, ' + span(q.pm) + ' afternoon');
    ['am', 'pm'].forEach(function(h){ var c = el('i', h), bar = el('b'); bar.style.width = Math.min(100, q[h] / 360 * 100) + '%'; c.appendChild(bar); b.appendChild(c); });
    b.appendChild(document.createTextNode(MON[i].charAt(0)));
    b.addEventListener('click', function(){ state.month = i + 1; setSun(); showSun(); });
    strip.appendChild(b);
  });
  $('sun-day').textContent = '21 ' + MON[state.month - 1] + ': ' + (d.wait ? 'working it out…' : tot ? 'sun inside ' + clock(d.first) + ' to ' + clock(d.last) + (tot < d.last - d.first - 10 ? ', with breaks' : '') + ', ' + span(tot) + '.' : 'no direct sun inside.');
  var amM = [], pmM = [], none = [], whole = data.every(function(q){ return !!q; }); data.forEach(function(q, i){ if(!q) return; if(q.am >= 30) amM.push(i); if(q.pm >= 30) pmM.push(i); if(q.am + q.pm < 30) none.push(i); });
  $('sun-year').textContent = !whole ? 'Working out the rest of the year…' : (amM.length ? 'Morning sun ' + listMonths(amM) + '. ' : 'No morning sun. ') + (pmM.length ? 'Afternoon sun ' + listMonths(pmM) + '. ' : 'No afternoon sun. ') + (none.length && none.length < 12 ? 'None ' + listMonths(none) + '.' : '');
  showNow();
}

/* ---------- filter, selection, card ---------- */
function anyType(){ for(var k in state.types) return true; return false; }
function bedOn(b){ var ks = bedKeys[b] || []; return ks.length > 0 && ks.every(function(k){ return state.types[k]; }); }
function matches(s){
  if(state.block != null) return String(s.b) === String(state.block);
  /* a filter stays on while a unit is open: the other matching stacks keep their colour */
  if(anyType()) return tSet(s).some(function(t){ return !!state.types[TK(typeOf[t])]; }) || s.n === state.sel;
  if(state.sel != null) return s.n === state.sel;
  return true;
}
function apply(){
  P.stacks.forEach(function(s){
    var r = byN[s.n], on = matches(s);
    [r.mats].concat(r.fmats ? Object.keys(r.fmats).map(function(f){ return r.fmats[f]; }) : []).forEach(function(M){ Object.keys(M).forEach(function(k){ var o = !on ? .14 : (state.open && (k === 'cap' ? !r.anyOpen : k !== 'open')) ? .16 : 1; M[k].opacity = o; M[k].depthWrite = o === 1; }); });
    r.lines.material.opacity = on ? .55 : .1; r.lab.material.opacity = on ? 1 : .25;
    r.arrow.visible = state.facing; r.arrow.material.opacity = (on ? 1 : .22) * r.arrow.userData.base; r.arrow.children[0].material.opacity = on ? .55 : .12;
    for(var f in r.floors){ var m = r.floors[f]; m.material = (state.sel === s.n && state.unit === +f) ? hiMat : (r.fmats && r.fmats[f] || r.mats)[m.userData.kind]; }
  });
  if(state.sel != null && state.unit != null){
    var r = byN[state.sel]; hiEdge.geometry.dispose(); hiEdge.geometry = new THREE.EdgesGeometry(r.geo); hiEdge.position.y = (r.s.dy || 0) + (state.unit - 1) * F; hiEdge.visible = true;
  }else hiEdge.visible = false;
  [].forEach.call(document.querySelectorAll('#beds .chip[data-bed]'), function(c){ c.setAttribute('aria-pressed', String(bedOn(c.dataset.bed))); });
  [].forEach.call(document.querySelectorAll('#types .chip'), function(c){ c.setAttribute('aria-pressed', String(!!state.types[c.dataset.type])); });
  dirty = true;
}
/* the units that the filter picks, in the order of the list */
function pool(){
  if(!anyType()) return [];
  var out = [];
  P.stacks.forEach(function(s){
    for(var f = s.lo; f <= s.hi; f++){ if(!state.types[TK(typeOf[tOf(s, f)])]) continue; var st = status(f, s.n); if(P.prices && state.open && st !== 'open') continue; out.push({n: s.n, f: f, b: isNaN(+s.b) ? s.b : +s.b, st: st, px: st === 'open' && SHOWPX ? PX[key(f, s.n)] : null}); }
  });
  if(state.sort === 'price') out.sort(function(a, b){ return (a.px == null) - (b.px == null) || a.px - b.px || a.b - b.b || a.n - b.n || a.f - b.f; });
  else out.sort(function(a, b){ return a.b - b.b || a.n - b.n || b.f - a.f; });
  return out;
}
function unitBtn(u){
  var b = el('button', u.st === 'sold' ? 'sold' : null, '#' + pad(u.f) + '-' + pad(u.n)); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
  b.appendChild(el('small', null, !P.prices ? layOf(u.n, u.f) : u.st === 'open' ? (SHOWPX ? short(u.px) : 'Available') : u.st === 'sold' ? 'Sold' : SHOWPX ? 'No price' : 'Not released'));
  b.addEventListener('click', function(){ select({stack: u.n, floor: u.f}); }); return b;
}
function refocus(){      /* back out to the whole site */
  if(!P.follow) return;
  var dlt = FOCUS.clone().sub(controls.target); controls.target.add(dlt); camera.position.add(dlt);
  var off = camera.position.clone().sub(controls.target), L = off.length(), want = Math.max(L, fitDist()); off.multiplyScalar(want / L); camera.position.copy(controls.target).add(off);
  controls.update(); dirty = true;
}
function showResults(){
  var box = $('results'), on = anyType() && state.sel == null && state.block == null; box.hidden = !on; if(!on) return;
  var list = pool(); box.textContent = '';
  var top = el('div', 'top'); top.appendChild(el('b', null, list.length + (list.length === 1 ? ' unit' : ' units')));
  if(SHOWPX && P.prices && list.length > 1){ var sb = el('button', null, state.sort === 'price' ? 'Sorted by price' : 'Sorted by block'); sb.type = 'button'; sb.setAttribute('aria-label', 'Change the order: now ' + sb.textContent.toLowerCase()); sb.addEventListener('click', function(){ state.sort = state.sort === 'price' ? 'stack' : 'price'; showResults(); layout(); }); top.appendChild(sb); }
  box.appendChild(top);
  if(!list.length){ box.appendChild(el('p', 'fine', 'No units match.')); return; }
  if(state.sort === 'price'){ var g = el('div', 'floors'); list.forEach(function(u){ g.appendChild(unitBtn(u)); }); box.appendChild(g); return; }
  var groups = [], by = {}; list.forEach(function(u){ if(!by[u.n]){ by[u.n] = {n: u.n, b: u.b, units: []}; groups.push(by[u.n]); } by[u.n].units.push(u); });
  if(groups.length === 1) state.openStack = groups[0].n;
  groups.forEach(function(gp){
    var T = typeOf[tOf(byN[gp.n].s, gp.units[0].f)], open = state.openStack === gp.n, lo = null; gp.units.forEach(function(u){ if(u.px != null && (lo == null || u.px < lo)) lo = u.px; });
    var hb = el('button', 'grp'); hb.type = 'button'; hb.setAttribute('aria-expanded', String(open));
    var sp = el('span', null, 'Blk ' + gp.b + ' · Stack ' + pad(gp.n)); sp.appendChild(el('small', null, T.id + SZ(byN[gp.n].s.sf || T.sqft, ' · ') + (byN[gp.n].s.lay ? ' · Type ' + byN[gp.n].s.lay : ''))); hb.appendChild(sp);
    hb.appendChild(el('em', null, gp.units.length + (gp.units.length === 1 ? ' unit' : ' units') + (lo != null ? ' · from ' + short(lo) : '')));
    hb.addEventListener('click', function(){ state.openStack = open ? null : gp.n; showResults(); layout(); }); box.appendChild(hb);
    if(open){ var g = el('div', 'floors'); gp.units.forEach(function(u){ g.appendChild(unitBtn(u)); }); box.appendChild(g); }
  });
}
function step(d){
  var list = pool(), i = -1; list.forEach(function(u, k){ if(u.n === state.sel && u.f === state.unit) i = k; });
  if(i < 0 || list.length < 2) return; var u = list[(i + d + list.length) % list.length]; select({stack: u.n, floor: u.f});
}
function showNav(){
  var on = anyType() && state.sel != null && !!state.unit; $('nav').hidden = !on; $('nav-sum').hidden = !on; if(!on) return;
  var list = pool(), i = -1; list.forEach(function(u, k){ if(u.n === state.sel && u.f === state.unit) i = k; });
  $('back').textContent = '‹ Back to ' + list.length + (list.length === 1 ? ' unit' : ' units');
  $('nav-pos').textContent = i >= 0 ? (i + 1) + ' of ' + list.length : '';
  $('prev').hidden = $('next').hidden = i < 0 || list.length < 2;
  var names = [].map.call(document.querySelectorAll('#types .chip[aria-pressed="true"]'), function(c){ return c.firstChild.nextSibling ? c.childNodes[1].textContent.trim() : c.textContent.trim(); });
  $('nav-sum').textContent = 'Showing: ' + names.join(', ') + (i < 0 ? '. This unit is outside the filter.' : '');
}
function showCard(){
  var card = $('card'), has = state.sel != null || state.block != null;
  var unit = state.sel != null && !!state.unit;
  card.hidden = !has; if(UI2 && has && $('app').classList.contains('dock-off')){ $('app').classList.remove('dock-off'); $('dock-toggle').textContent = 'Hide panel'; $('dock-toggle').setAttribute('aria-expanded', 'true'); }
  $('app').classList.toggle('has-card', has);
  if(UI2 && has && innerWidth >= 760) setTimeout(function(){ var c = $('card'); if(c && !c.hidden) c.scrollIntoView({block: 'nearest'}); }, 30); $('app').classList.toggle('has-unit', unit);
  $('card-px').hidden = true; $('floorbox').hidden = true; $('unitbox').hidden = true; $('card-fine').hidden = true; $('card-sub').hidden = false;
  /* the time slider lives with the sun guide while a unit is open, and in the dock otherwise */
  var slot = unit ? $(ONE ? 'timeslot2' : 'timeslot') : $('dock'), tr = $('timerow'); if(tr.parentNode !== slot){ if(unit) slot.appendChild(tr); else slot.insertBefore(tr, $('note')); }
  if(state.sel != null){
    var r = byN[state.sel], s = r.s, f = state.unit, T = typeOf[tOf(s, f)];
    $('card-sw').style.background = cssCol(T.color);
    $('card-title').textContent = f ? '#' + pad(f) + '-' + pad(s.n) + ', Blk ' + s.b : 'Stack ' + pad(s.n);
    $('card-sub').textContent = f ? '' : (P.noAddr ? 'Blk ' + s.b + ', ' + P.street : 'Blk ' + s.b + ', ' + s.b + ' ' + P.street); $('card-sub').hidden = !!f;
    $('card-a').textContent = HASLAY ? T.name + SZ(s.sf || T.sqft, ', ') + (f && s.lay ? ', Type ' + ((s.lf && s.lf[f]) || s.lay) : '')
      : T.name + (T.name === T.id ? '' : ', ' + T.id) + (f === 1 && P.groundPES ? '(p)' : '') + SZ(T.sqft, ', ');
    if(f && P.prices){
      var st = status(f, s.n), px = $('card-px'); px.hidden = false; px.className = 'px' + (st === 'sold' ? ' sold' : ''); px.textContent = '';
      if(st === 'open' && !SHOWPX) px.appendChild(document.createTextNode('Available'));
      else if(st === 'open'){ var k = PX[key(f, s.n)]; px.appendChild(document.createTextNode(money(k) + ' · $' + Math.round(k * 1000 / T.sqft).toLocaleString() + ' psf')); }
      else px.appendChild(document.createTextNode(st === 'sold' ? 'Sold' : SHOWPX ? 'No price listed' : 'Not released'));
    }
    $('card-b').textContent = f ? (!UI2 ? (f === 1 && P.groundPES ? 'Ground storey unit with a private enclosed space in place of the balcony.' : '') : (s.lay ? 'Layout ' + ((s.lf && s.lf[f]) || s.lay) + ' in the developer\'s ' + (P.laySrc || 'brochure') + '. ' : '') + (P.plans[tOf(s, f)] || RP ? '' : (P.noPlanNote || ''))) : '#' + pad(s.lo) + '-' + pad(s.n) + ' to #' + pad(s.hi) + '-' + pad(s.n) + ', ' + (s.hi - s.lo + 1) + ' units.' + (s.lo > 1 ? ' Units start at the ' + ord(s.lo) + ' storey.' : '');
    if(f && P.fromPx && P.fromPx[T.id]) $('card-b').textContent = 'Guide price from ' + P.fromPx[T.id] + '. This is the starting price for the type, not this unit\'s price.'; $('card-b').hidden = !$('card-b').textContent;
    $('card-c').textContent = 'Balcony faces ' + ptWord(s.brg) + '.' + (s.sure ? '' : ' Facing to be confirmed against the floor plan.');
    var box = $('floors'), shown = 0; box.textContent = ''; $('floorbox').hidden = false;
    var only = P.prices && state.open;      /* with Available only on, the sold units of the stack are left out */
    for(var ff = s.hi; ff >= s.lo; ff--)(function(ff){
      var st = status(ff, s.n); if(only && st !== 'open' && ff !== f) return; shown++;
      var b = el('button', st === 'sold' ? 'sold' : null, '#' + pad(ff) + '-' + pad(s.n)); b.type = 'button'; b.setAttribute('aria-pressed', String(ff === f));
      b.appendChild(el('small', null, !P.prices ? layOf(s.n, ff) : st === 'open' ? (SHOWPX ? short(PX[key(ff, s.n)]) : 'Available') : st === 'sold' ? 'Sold' : SHOWPX ? 'No price' : 'Not released'));
      b.addEventListener('click', function(){ select({stack: s.n, floor: ff}); }); box.appendChild(b);
    })(ff);
    $('floor-h').textContent = (only ? 'Available in stack ' : 'Units in stack ') + pad(s.n);
    if(!shown) box.appendChild(el('p', 'fine', 'No units available in this stack.'));
    if(f){
      if(P.plans[tOf(s, f)] || RP){ $('unitbox').hidden = false; showSun(); }
      var fine = $('card-fine'); fine.hidden = false; fine.textContent = (P.prices ? (SHOWPX ? 'Indicative prices, ' : 'Availability per ') + P.priceSource + ', ' + P.priceAsOf + '. ' : '') + 'Sun is an estimate. ';
      var how = el('button', null, 'How this is worked out'); how.type = 'button'; how.addEventListener('click', function(){ $('disc').hidden = false; }); fine.appendChild(how);
    }
  }else if(state.block != null){
    var ss = blocks[state.block], u = 0, av = 0; ss.forEach(function(s){ for(var q = s.lo; q <= s.hi; q++){ u++; if(status(q, s.n) === 'open') av++; } });
    $('card-sw').style.background = 'var(--chip-on)';
    $('card-title').textContent = 'Blk ' + state.block;
    $('card-sub').textContent = P.noAddr ? P.street : state.block + ' ' + P.street;
    $('card-a').textContent = ss.length + ' stacks, ' + u + ' units' + (P.prices ? ', ' + av + ' available' : '') + ', ' + Math.max.apply(null, ss.map(function(s){ return s.hi; })) + ' storeys';
    $('card-b').hidden = false; $('card-b').textContent = 'Stacks ' + ss.map(function(s){ return pad(s.n); }).sort().join(', ');
    $('card-c').textContent = [].concat.apply([], ss.map(tSet)).filter(function(v, i, a){ return a.indexOf(v) === i; }).map(function(t){ return typeOf[t].name + ' (' + t + ')'; }).join(', ');
  }
  showNav(); showResults();
  if(AG){
    var cu = state.sel != null && state.unit ? byN[state.sel] : null; $('cta').hidden = !cu; $('agent').hidden = false; if(!cu) $('pa').hidden = true;
    if(cu){
      var un = '#' + pad(state.unit) + '-' + pad(cu.s.n), what = P.name + ' ' + un + ' (' + cu.T.name + SZ(cu.s.sf || cu.T.sqft, ', ') + ')', hi = 'Hi ' + AG.name.split(' ')[0] + ', ';
      $('cta-a').href = waLink(hi + 'I am looking at ' + what + '. Could you send me the price analysis?');
      showPA(cu, state.unit);
      $('cta-b').href = waLink(hi + 'I would like to book a showflat visit for ' + P.name + '. I am looking at ' + un + '.');
    }
  }
  if(anyType() && state.sel != null && state.unit) $('floorbox').hidden = true;      /* the list does this job while a filter is on */
  layout();
}
function select(o){
  o = o || {};
  state.sel = o.stack != null && byN[o.stack] ? +o.stack : null;
  state.unit = state.sel != null && o.floor != null && +o.floor >= byN[state.sel].s.lo && +o.floor <= byN[state.sel].s.hi ? +o.floor : null;
  state.block = state.sel == null && o.block != null && blocks[o.block] ? o.block : null;
  if(state.sel != null || state.block != null) $('hint').classList.add('gone');
  apply(); showCard();
  if(P.follow){     /* on a large site, bring the chosen stack to the middle and come in close enough to read it */
    var tg = new THREE.Vector3(FOCUS.x, 0, FOCUS.z);
    if(state.sel != null){ var r = byN[state.sel]; tg.set(r.c[0], state.unit ? (r.s.dy || 0) + (state.unit - .5) * F : r.top / 2, r.c[1]); }
    var dlt = tg.clone().sub(controls.target); controls.target.add(dlt); camera.position.add(dlt);
    if(state.sel != null){ var off = camera.position.clone().sub(controls.target), L = off.length(), want = Math.min(L, P.follow); off.multiplyScalar(want / L); camera.position.copy(controls.target).add(off); }
    controls.update(); dirty = true;
  }
}
$('close').addEventListener('click', function(){ select(null); refocus(); });
$('back').addEventListener('click', function(){ select(null); refocus(); });
$('prev').addEventListener('click', function(){ step(-1); });
$('next').addEventListener('click', function(){ step(1); });
function cssCol(c){ return typeof c === 'number' ? '#' + ('00000' + c.toString(16)).slice(-6) : c; }
function chip(row, html, data, fn){
  var b = el('button', 'chip'); b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-pressed', 'false');
  Object.keys(data).forEach(function(k){ b.dataset[k] = data[k]; }); b.addEventListener('click', fn); $(row).appendChild(b); return b;
}
/* the first filter row groups types by bedroom count, or by the project's own groups (P.groups, with each type's grp) */
function BK(T){ return P.groups ? T.grp : T.bed; }
/* the second row lists each unit type, or the project's own type groups (P.typeGroups, with each type's tg) */
function TK(T){ return P.typeGroups ? 'g' + T.tg : T.id; }
var bedCount = {}, typeCount = {}, bedKeys = {};
/* a bedroom button switches on every type of that bedroom count; a type button then adds or takes away one type */
P.types.forEach(function(T){ var b = BK(T), k = TK(T); (bedKeys[b] = bedKeys[b] || []); if(bedKeys[b].indexOf(k) < 0) bedKeys[b].push(k); });
function pickType(k){ var had = state.sel != null; state.sel = null; state.unit = null; state.block = null; state.openStack = null; if(state.types[k]) delete state.types[k]; else state.types[k] = 1; apply(); showCard(); if(had) refocus(); }
P.stacks.forEach(function(s){ for(var f = s.lo; f <= s.hi; f++){ var t = tOf(s, f), T = typeOf[t]; bedCount[BK(T)] = (bedCount[BK(T)] || 0) + 1; typeCount[t] = (typeCount[t] || 0) + 1; } });
/* with Available only as the starting view, the filters list only what can still be bought, and count available units */
var openBed = {}, openType = {};
P.stacks.forEach(function(s){ for(var f = s.lo; f <= s.hi; f++) if(status(f, s.n) === 'open'){ var t0 = tOf(s, f), T0 = typeOf[t0]; openBed[BK(T0)] = (openBed[BK(T0)] || 0) + 1; openType[t0] = (openType[t0] || 0) + 1; } });
if(P.prices){ var oc = chip('beds', (P.openLabel || 'Available only') + ' <small>' + nOpen + '</small>', {}, function(){ state.open = !state.open; oc.setAttribute('aria-pressed', String(state.open)); apply(); showCard(); }); oc.setAttribute('aria-pressed', String(state.open)); }
Object.keys(bedCount).sort(function(a, b){ return a - b; }).forEach(function(b){
  if(P.openOnly && !openBed[b] && !P.allBeds) return;
  chip('beds', (P.groups ? P.groups[b - 1] : b + (P.bedWord || '-bedroom')) + ' <small>' + (P.openOnly ? openBed[b] || 0 : bedCount[b]) + '</small>', {bed: b}, function(){ var on = bedOn(b), had = state.sel != null; state.sel = null; state.unit = null; state.block = null; state.types = {}; state.openStack = null; if(!on) bedKeys[b].forEach(function(k){ state.types[k] = 1; }); apply(); showCard(); if(had) refocus(); });
});
if(P.typeGroups) P.typeGroups.forEach(function(name, i){
  var k = 'g' + (i + 1), mine = P.types.filter(function(T){ return T.tg === i + 1; }), n = 0;
  mine.forEach(function(T){ n += (P.openOnly ? openType[T.id] : typeCount[T.id]) || 0; });
  if(!mine.length || !n) return;
  chip('types', '<i style="background:' + cssCol(mine[0].color) + '"></i>' + name + ' <small>' + n + '</small>', {type: k}, function(){ pickType(k); });
});
else P.types.forEach(function(T){
  if(P.openOnly && !openType[T.id]) return;
  chip('types', '<i style="background:' + cssCol(T.color) + '"></i>' + T.id + ' <small>' + SZ(T.sqft, '', ' · ') + (P.openOnly ? openType[T.id] : typeCount[T.id]) + '</small>', {type: T.id}, function(){ pickType(T.id); });
});
MON.forEach(function(m, i){ chip('months', m, {m: i + 1}, function(){ state.month = i + 1; setSun(); if(state.unit) showSun(); }); });
$('time').addEventListener('input', function(){ stop(); state.min = +this.value; setSun(); });
var playing = null;
function setMode(md){
  state.mode = RP ? md : 'now'; if(state.mode !== 'now') stop();
  [].forEach.call(document.querySelectorAll('#modes .chip'), function(c){ c.setAttribute('aria-pressed', String(c.dataset.mode === state.mode)); });
  $('timerow').hidden = state.mode !== 'now';
  var hk = $('heat-key'); hk.hidden = state.mode === 'now';
  if(!hk.firstChild){
    hk.appendChild(document.createTextNode('Hours of direct sun, light = under 1 h, dark = 6 h or more:'));
    [['Morning', 'm'], ['Afternoon', 'h'], ['Both', 'g']].forEach(function(r){ var sp = el('span'), i = el('i'); i.style.background = 'linear-gradient(90deg,' + HEAT[r[1]].map(function(c){ return 'rgb(' + c.join(',') + ')'; }).join(',') + ')'; sp.appendChild(i); sp.appendChild(document.createTextNode(r[0])); hk.appendChild(sp); });
  }
  showNow(); layout();
}
[].forEach.call(document.querySelectorAll('#modes .chip'), function(c){ c.addEventListener('click', function(){ setMode(c.dataset.mode); }); });
$('modes').hidden = !RP;
function stop(){ if(playing){ playing = null; $('play').textContent = 'Play'; } }
$('play').addEventListener('click', function(){ if(playing){ stop(); return; } if(state.min >= 1160) state.min = 390; playing = {t0: performance.now(), m0: state.min}; $('play').textContent = 'Stop'; });

/* ---------- camera ---------- */
var anim = null, reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function sph(){ return new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, controls.target)); }
function fly(az, pol, dist){
  var a = sph(), from = {t: a.theta, p: a.phi, r: a.radius}, to = {t: az, p: pol, r: dist};
  var d = to.t - from.t; while(d > Math.PI) d -= 2 * Math.PI; while(d < -Math.PI) d += 2 * Math.PI; to.t = from.t + d;
  anim = {from: from, to: to, t0: performance.now(), ms: reduced ? 1 : 700};
}
var up = P.up * RAD;      /* bearing of "up" on the site plan */
function azFrom(bearing){ return Math.PI - (bearing - P.up) * RAD; }   /* camera standing at this bearing from the site */
function fitDist(){ return P.radius * 1.12 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, W / H * .95); }
P.views.forEach(function(v){ chip('views', v.name, {}, function(){ fly(azFrom(v.from), v.el * RAD, fitDist() * (v.zoom || 1)); }); });
if(P.dists && P.dists.length){ var dc = chip('views', 'Distances', {}, function(){ distOn = !distOn; distGrp.visible = distOn; dc.setAttribute('aria-pressed', String(distOn)); placeLabels(); dirty = true; }); dc.setAttribute('aria-pressed', String(distOn)); distGrp.visible = distOn; }
var fchip = chip('views', 'Balcony arrows', {}, function(){ state.facing = !state.facing; fchip.setAttribute('aria-pressed', String(state.facing)); apply(); });
fchip.setAttribute('aria-pressed', 'true');
$('compass').addEventListener('click', function(){ fly(up, .02, fitDist() * 1.15); });
function setView(az, pol, dist){ camera.position.setFromSpherical(new THREE.Spherical(dist, pol, az)).add(controls.target); controls.update(); }

/* ---------- picking ---------- */
var pick = new THREE.Raycaster(), down = null;
canvas.addEventListener('pointerdown', function(e){ down = [e.clientX, e.clientY]; $('hint').classList.add('gone'); });
canvas.addEventListener('pointerup', function(e){
  if(!down || Math.abs(e.clientX - down[0]) + Math.abs(e.clientY - down[1]) > 8) return;
  var r = canvas.getBoundingClientRect();
  pick.setFromCamera({x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1}, camera);
  var hit = pick.intersectObjects(meshes, false)[0];
  if(!hit){ select(null); return; }
  var u = hit.object.userData; select({stack: u.stack.n, floor: u.floor || u.stack.lo});
});

/* ---------- layout and loop ---------- */
var dirty = true, needle = $('needle');
function layout(){
  var wide = W >= 760, card = !$('card').hidden, dk = $('dock');
  document.documentElement.style.setProperty('--dock-h', (ONE && wide ? 0 : dk.offsetHeight) + 'px');
  /* keep the model clear of the panels: shift the picture away from what covers it */
  var coverX, coverY;
  if(ONE){ coverX = wide ? dk.offsetWidth + 16 : 0; coverY = wide ? 0 : dk.offsetHeight; }
  else { coverY = dk.offsetHeight * (wide ? .9 : 1) + (!wide && card ? $('card').offsetHeight + 10 : 0); coverX = wide && card ? $('card').offsetWidth + 16 : 0; }
  camera.setViewOffset(W, H, Math.round(coverX / 2), Math.round(coverY / 2), W, H); camera.updateProjectionMatrix(); dirty = true;
}
function resize(){
  var r = $('app').getBoundingClientRect(); W = r.width; H = r.height;
  renderer.setSize(W, H, false); camera.aspect = W / H; layout(); showNow();
}
window.addEventListener('resize', resize);
controls.addEventListener('change', function(){ dirty = true; });
function loop(t){
  requestAnimationFrame(loop);
  if(anim){
    var k = Math.min(1, (t - anim.t0) / anim.ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    setView(anim.from.t + (anim.to.t - anim.from.t) * e, anim.from.p + (anim.to.p - anim.from.p) * e, anim.from.r + (anim.to.r - anim.from.r) * e);
    if(k >= 1) anim = null; dirty = true;
  }
  if(playing){       /* a day in about 14 seconds */
    var m = playing.m0 + (t - playing.t0) / 14000 * 780; m = Math.round(m / 2) * 2;
    if(m >= 1170){ m = 1170; stop(); } if(m !== state.min){ state.min = m; setSun(); }
  }
  controls.update();
  if(!dirty) return; dirty = false;
  renderer.render(scene, camera); placeLabels();
  needle.setAttribute('transform', 'rotate(' + (sph().theta / RAD - P.up).toFixed(1) + ')');
}
resize(); setSun();
var v0 = P.views[0]; setView(azFrom(v0.from), v0.el * RAD, fitDist() * (v0.zoom || 1));
requestAnimationFrame(loop);
if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ P.stacks.forEach(function(s){ byN[s.n].lab.material.map = roofLabel(s.n); }); dirty = true; });
window.__tr = {select: select, state: state, fly: fly, unitSun: unitSun, sunAt: sunAt, sunIn: sunIn, setSun: setSun};
var hs = (location.hash || '').match(/s(\d+)(?:f(\d+))?(?:-([a-z0-9]{6}))?/); if(hs && hs[2] && hs[3]){ paCodes[key(+hs[2], +hs[1])] = hs[3]; paSave(); }
if(hs) select({stack: +hs[1], floor: hs[2] ? +hs[2] : null});
})();
