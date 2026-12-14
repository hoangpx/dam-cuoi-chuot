/* Chương IV · lịch trong sổ tay và lễ hội theo mùa (a player's ideas passed on by the owner, 2026-12-13: "thêm lịch và ghi chú trong sổ tay,
   thêm các sự kiện và lễ hội theo mùa: Tết, Trung Thu, rằm...").
   LỊCH: the book's tab "Lịch" shows one lunar month (30 days, the same calendar as tamly.js c4Lunar) as a grid; browse months with ‹ ›.
   Marks: red = a festival, ochre = cụ Lý collects the market dues, green = my note. Tap a day to read it and write a note of up to 80 letters
   (SAVE4.cal = { gameDay: text }); the morning sheet repeats today's and tomorrow's notes. Under the grid: the notes still to come.
   LỄ HỘI: Tết (tet.js) was already there. New: Rằm tháng Giêng, Thanh minh (3/3, bánh trôi bánh chay), Đoan Ngọ (5/5), Vu Lan (15/7) and
   Trung Thu (15/8). Through c4CalK (tamly.js), which the village's stalls and the town's shops both ask, each festival lifts what sells at it
   (offerings, eating, trade, lamps) on its day, a little on the two days before, a trace the day after. The morning sheet announces it, and on
   the day offers one thing to do (SAVE4.leDone[key] = lunar year): spend some money, every known neighbour likes the stall a little more and
   the day is busier still. Lanterns hang along the village lane from two days before to the day itself. Both parts apply to the town too
   through c4CalK; the sheet and the button live in the village's morning only. */
const C4_LE = [
  { k: 'ram1', name: 'Rằm tháng Giêng', m: 1, d: 15, b: { le: 1.3, an: 1.15 }, hint: 'Rằm đầu năm, ai cũng đi lễ chùa. Hương, hoa quả, trầu cau bán chạy.',
    act: ['Thắp đèn lễ Nguyên Tiêu', 120, 'Cả xóm ra đình thắp đèn, ai cũng khen vợ chồng chu đáo.'] },
  { k: 'thanhminh', name: 'Tết Hàn thực', m: 3, d: 3, b: { an: 1.35, le: 1.15 }, hint: 'Mồng ba tháng Ba, nhà nào cũng làm bánh trôi bánh chay. Đồ ăn bán chạy.',
    act: ['Biếu hàng xóm bánh trôi bánh chay', 150, 'Mỗi nhà nhận một đĩa bánh nhỏ, ai cũng vui.'] },
  { k: 'doanngo', name: 'Tết Đoan Ngọ', m: 5, d: 5, b: { an: 1.3, cd: 1.15, le: 1.2 }, hint: 'Mồng năm tháng Năm, giết sâu bọ: rượu nếp, hoa quả, bánh tro.',
    act: ['Biếu hàng xóm rượu nếp, quả mận', 150, 'Hàng xóm nhận rượu nếp, ai cũng khen quán có lòng.'] },
  { k: 'vulan', name: 'Rằm tháng Bảy (Vu Lan)', m: 7, d: 15, b: { le: 1.45, an: 1.2, ty: 1.05 }, hint: 'Rằm tháng Bảy, cúng cô hồn, báo hiếu cha mẹ. Đồ lễ bán chạy nhất.',
    act: ['Góp gạo muối bố thí cô hồn', 200, 'Cả xóm biết vợ chồng nhà này hay làm phúc.'] },
  { k: 'trungthu', name: 'Tết Trung Thu', m: 8, d: 15, b: { an: 1.4, mv: 1.6, cd: 1.25, le: 1.2 }, hint: 'Rằm tháng Tám, trẻ con rước đèn phá cỗ. Bánh, hoa quả, đèn lồng đắt hàng.',
    act: ['Phá cỗ Trung Thu cho trẻ con', 250, 'Lũ trẻ rước đèn quanh chợ, cha mẹ nào cũng quý quán.'] },
];
// days kept only on the calendar (their sales effect is in tet.js / tamly.js)
const C4_LE_CAL = [
  { m: 1, d: 1, name: 'Tết Nguyên Đán', hint: 'Mồng một Tết: cả làng nghỉ ngơi, thăm họ hàng. Chợ vắng hơn thường.' },
  { m: 12, d: 23, name: 'Ông Công ông Táo', hint: 'Hai mươi ba tháng Chạp: cúng tiễn ông Táo, người đi sắm Tết đông dần.' },
  { m: 12, d: 30, name: 'Giao thừa', hint: 'Chiều ba mươi chợ họp cuối năm, khách đông nhất. Tối là giao thừa.' },
];
const c4LeL = day => ((day === undefined ? SAVE4.day : day) - 1 + C4_LUNAR0);
const c4LeLf = f => (f.m - 1) * 30 + f.d - 1;
// days from today to a festival, in -180…179 (0 = today)
const c4LeDiff = (f, day) => ((c4LeLf(f) - c4LeL(day) % 360 + 540) % 360) - 180;
function c4LeAt(day) {       // the festival (or kept day) on a game day, or null
  const { m, d } = c4Lunar(day);
  return C4_LE.find(f => f.m === m && f.d === d) || C4_LE_CAL.find(f => f.m === m && f.d === d) || null;
}
function c4LeNow() {         // { f, diff }: a festival today (diff 0), in one or two days, or just gone (−1)
  for (const f of C4_LE) { const t = c4LeDiff(f); if (t >= -1 && t <= 2) return { f, diff: t }; }
  return null;
}
function c4LeNext() {        // the nearest coming festival or kept day, with the days left
  let best = null;
  for (const f of [...C4_LE, ...C4_LE_CAL]) { const t = (c4LeLf(f) - c4LeL() % 360 + 360) % 360; if (!best || t < best.t) best = { f, t }; }
  return best;
}
// the sales boost: asked by the village's stalls and the town's shops through c4CalK
function c4LeK(cat, tag) {
  const n = c4LeNow(); if (!n) return 1;
  const b = n.f.b, v = Math.max(b[cat] || 1, tag === 'le' ? b.le || 1 : 1);
  const part = n.diff === 0 ? 1 : n.diff > 0 ? .4 : .2;                   // the day itself, the two days before, the day after
  const done = n.diff === 0 && SAVE4.leDone && SAVE4.leDone[n.f.k] === c4Lunar().y ? 1.1 : 1;   // the thing done on the day brings still more folk
  return (1 + (v - 1) * part) * done;
}
{ const cal0 = c4CalK; c4CalK = function (cat, tag) { return cal0.apply(this, arguments) * c4LeK(cat, tag); }; }

/* ---------- the morning sheet ---------- */
function c4LeBlock() {
  let h = '';
  const n = c4LeNow();
  if (n && n.diff >= 0) {
    const f = n.f, done = SAVE4.leDone && SAVE4.leDone[f.k] === c4Lunar().y;
    h += `<div class="tet le"><p><b>${n.diff === 0 ? 'Hôm nay là ' : n.diff === 1 ? 'Mai là ' : 'Còn ' + n.diff + ' ngày nữa là '}${f.name}.</b> ${f.hint}</p>`;
    if (n.diff === 0) h += done ? '<p class="hint">Năm nay vợ chồng đã làm lễ rồi.</p>'
      : `<div class="row"><button class="btn" data-le="${f.k}"${SAVE4.money < f.act[1] ? ' disabled' : ''}>${f.act[0]} · ${c4Money(f.act[1])}</button></div>`;
    h += '</div>';
  }
  const cal = SAVE4.cal || {}, t0 = cal[SAVE4.day], t1 = cal[SAVE4.day + 1];
  if (t0 || t1) h += `<div class="heard cal"><b>Trong sổ ghi:</b>${t0 ? `<p>• Hôm nay: ${c4LeEsc(t0)}</p>` : ''}${t1 ? `<p>• Ngày mai: ${c4LeEsc(t1)}</p>` : ''}</div>`;
  return h;
}
const c4LeEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
{ const am0 = c4Morning;
  c4Morning = function () {
    const r = am0.apply(this, arguments);
    const b = $('#c4amB'), h = c4LeBlock(); if (b && h && !b.querySelector('.le, .heard.cal')) b.insertAdjacentHTML('afterbegin', h);
    return r;
  }; }
addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-le]'); if (!b || b.disabled) return;
  const f = C4_LE.find(x => x.k === b.dataset.le); if (!f) return;
  const y = c4Lunar().y; if (SAVE4.money < f.act[1] || (SAVE4.leDone && SAVE4.leDone[f.k] === y)) return;
  SAVE4.money -= f.act[1]; if (typeof c4SpNote === 'function') c4SpNote('Lễ hội', f.act[1]);
  (SAVE4.leDone = SAVE4.leDone || {})[f.k] = y;
  for (const p of c4People().list) if (c4Known(p.id)) c4Bump(p.id, 4);
  persist4(); AU.tap(); toast(f.act[2], 3.2);
  const box = b.closest('.le'); if (box) { const row = b.closest('.row'); if (row) row.outerHTML = '<p class="hint">Năm nay vợ chồng đã làm lễ rồi.</p>'; }
  if (typeof c4Hud === 'function') try { c4Hud(); } catch (er) {}
}, true);

/* ---------- lanterns along the lane ---------- */
{ const fx0 = c4FxItems;
  c4FxItems = function (items, g, vis) {
    fx0(items, g, vis);
    if (c4LookCtx !== undefined) return;
    const n = c4LeNow(); if (!n || n.diff < 0) return;
    const lo = C4.camX - 200, hi = C4.camX + c4View().vw + 200, st = 520;
    for (let x = Math.floor(lo / st) * st; x < hi; x += st) if (x >= 0 && x <= C4_W && vis(x, 300)) { const X = x; items.push({ z: -.45, f: () => dp(g, lkDecoPart('day'), X, C4_Y0 - 70, 0, 1.5, 1.5) }); }
  }; }

/* ---------- the book's Lịch tab ---------- */
const C4_LICH = { off: 0, sel: null };
function c4LichTab() {
  const L = c4LeL(), today = SAVE4.day;
  let mi = Math.floor(L / 30) + C4_LICH.off; if (mi < Math.ceil(C4_LUNAR0 / 30)) { mi = Math.ceil(C4_LUNAR0 / 30); C4_LICH.off = mi - Math.floor(L / 30); }
  const L0 = mi * 30, cal = SAVE4.cal || {}, sel = C4_LICH.sel === null ? today : C4_LICH.sel;
  const nx = c4LeNext();
  let h = `<div class="lichHead"><button data-lm="-1" aria-label="Tháng trước">‹</button><b>Tháng ${C4_MONTHS[mi % 12]} · năm ${Math.floor(mi / 12) + 1}</b><button data-lm="1" aria-label="Tháng sau">›</button></div>`;
  h += '<div class="lichGrid">';
  for (let i = 0; i < 30; i++) {
    const day = L0 + i - C4_LUNAR0 + 1, off = day < 1;
    const fe = !off && C4_LE.some(f => f.m === mi % 12 + 1 && f.d === i + 1) || (!off && C4_LE_CAL.some(f => f.m === mi % 12 + 1 && f.d === i + 1));
    const thue = !off && day % C4_DUES_EVERY === 0, note = !off && cal[day];
    h += `<button class="lc${off ? ' off' : ''}${day === today ? ' today' : ''}${day === sel ? ' sel' : ''}${day < today ? ' past' : ''}" data-lcd="${day}"${off ? ' disabled' : ''}><b>${i + 1}</b><span>${fe ? '<i class="f"></i>' : ''}${thue ? '<i class="t"></i>' : ''}${note ? '<i class="n"></i>' : ''}</span></button>`;
  }
  h += '</div><p class="lichKey"><i class="f"></i> lễ hội <i class="t"></i> cụ Lý thu tiền chợ <i class="n"></i> ghi chú</p>';
  if (nx) h += `<p class="hint">Sắp tới: <b>${nx.f.name}</b> · ${nx.t === 0 ? 'hôm nay' : nx.t === 1 ? 'ngày mai' : 'còn ' + nx.t + ' ngày'}.</p>`;
  // the chosen day
  if (sel >= 1) {
    const f = c4LeAt(sel), thue = sel % C4_DUES_EVERY === 0, rel = sel === today ? 'hôm nay' : sel === today + 1 ? 'ngày mai' : sel < today ? `${today - sel} ngày trước` : `${sel - today} ngày nữa`;
    h += `<h4>${c4LunarText(sel)[0].toUpperCase() + c4LunarText(sel).slice(1)} <small>· ngày ${sel} · ${rel}</small></h4>`;
    if (f) h += `<p><b>${f.name}.</b> ${f.hint}</p>`;
    if (thue) h += '<p>Cụ Lý đi thu tiền chợ, nhớ để dành sẵn.</p>';
    h += `<div class="lichNote"><input type="text" id="lichIn" maxlength="80" placeholder="Ghi chú cho ngày này: đơn hẹn, tiền nợ, việc cần nhớ" value="${c4LeEsc(cal[sel] || '')}"><div class="row"><button class="btn" data-lsave="${sel}">Ghi</button>${cal[sel] ? `<button class="btn alt" data-ldel="${sel}">Xoá</button>` : ''}</div></div>`;
  }
  const ahead = Object.keys(cal).map(Number).filter(d => d >= today).sort((a, b) => a - b).slice(0, 6);
  if (ahead.length) h += '<h4>Việc đã ghi</h4>' + ahead.map(d => `<button class="lichRow" data-lcd="${d}"><b>${d === today ? 'Hôm nay' : d === today + 1 ? 'Mai' : 'Ngày ' + d}</b> ${c4LeEsc(cal[d])}</button>`).join('');
  else h += '<p class="hint">Chưa có gì ghi. Bấm một ngày để ghi đơn hẹn, tiền nợ, việc cần nhớ.</p>';
  return h;
}
function c4LichWire() {
  const root = $('#c4noteB'), again = () => { AU.tap(); c4OpenNotes('lich'); };
  root.querySelectorAll('[data-lm]').forEach(b => b.addEventListener('click', () => { C4_LICH.off += +b.dataset.lm; again(); }));
  root.querySelectorAll('[data-lcd]').forEach(b => b.addEventListener('click', () => {
    C4_LICH.sel = +b.dataset.lcd; const m = Math.floor(c4LeL(C4_LICH.sel) / 30); C4_LICH.off = m - Math.floor(c4LeL() / 30); again(); }));
  const save = day => { const v = ($('#lichIn').value || '').trim().slice(0, 80), cal = SAVE4.cal = SAVE4.cal || {};
    if (v) { if (!cal[day] && Object.keys(cal).length >= 90) { toast('Sổ ghi đầy rồi, xoá bớt đi.', 2); return; } cal[day] = v; } else delete cal[day];
    persist4(); C4_LICH.sel = day; again(); };
  root.querySelectorAll('[data-lsave]').forEach(b => b.addEventListener('click', () => save(+b.dataset.lsave)));
  root.querySelectorAll('[data-ldel]').forEach(b => b.addEventListener('click', () => { if (SAVE4.cal) delete SAVE4.cal[+b.dataset.ldel]; persist4(); C4_LICH.sel = +b.dataset.ldel; again(); }));
  const inp = $('#lichIn'); if (inp) { inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const b = root.querySelector('[data-lsave]'); if (b) b.click(); } }); inp.addEventListener('keyup', e => e.stopPropagation()); }
}

/* ---------- the town (Phố Huyện): lanterns along the street, the festival block on the betel house's sheet ---------- */
// the notebook of the town is the village's (ch4b/motso.js), so its Lịch tab is already there
if (typeof p4TownBridgeItems === 'function') {
  const br0 = p4TownBridgeItems;
  p4TownBridgeItems = function (items, g, vis) {
    br0(items, g, vis);
    const n = c4LeNow(); if (!n || n.diff < 0) return;
    const lo = P4.camX - 200, hi = P4.camX + p4View().vw + 200, st = 520;
    for (let x = Math.floor(lo / st) * st; x < hi; x += st) if (x >= 0 && x <= P4_W && vis(x, 300)) { const X = x; items.push({ z: -.45, f: () => dp(g, lkDecoPart('day'), X, P4_Y0 - 60, 0, 1.4, 1.4) }); }
  };
}
if (typeof p4HomeDraw === 'function') {
  const hd0 = p4HomeDraw;
  p4HomeDraw = function () {
    const r = hd0.apply(this, arguments);
    const b = $('#p4homeB'), h = c4LeBlock(); if (b && h && !b.querySelector('.le, .heard.cal')) b.insertAdjacentHTML('afterbegin', h);
    return r;
  };
}
