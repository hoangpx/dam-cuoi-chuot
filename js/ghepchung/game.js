/* Chương X · Ghép Chung 共拼 (owner, 2026-10-20: "làm giống chương hội làng: ai cũng vào ghép được, nhiều người ghép cùng lúc"): ONE jigsaw of
   1000 pieces (the big print of chương IX) shared by everybody. The server (server/phong-choi/src/jigsaw.js, class Jigsaw) keeps every
   group of pieces for good and decides who holds what and what joins; this file draws it with chương IX's engine (js/ghep/manh.js, its
   G.net hooks) and shows the others: the group someone lifts rises on every screen with their name, a join is seen by all.
   Each piece you join is worth 10 đồng (paid into chương IV's purse when the server says so). Small list of the people at the bottom,
   emotes and chat like Hội Làng (hlChatOpen with HL_CHAT_NET), and a board of all time: who has joined how many pieces (at least one). */
let JG_SAVE = { pieces: 0 };
try { const s = JSON.parse(localStorage.getItem('dcc.jg') || 'null'); if (s && typeof s.pieces === 'number') JG_SAVE = Object.assign(JG_SAVE, s); } catch (e) {}
const jgPersist = () => { try { localStorage.setItem('dcc.jg', JSON.stringify(JG_SAVE)); } catch (e) {} };

const JG = { tab: 'chung', gvel: 0, G: null, im: null, welcome: null, id: null, players: [], conn: 'connecting', chat: new Map(), emo: new Map(), tray: false, trayBtns: [], btns: [], ui: null, board: null, bscroll: 0, drag: null, t: 0, flash: null, st: 0, mvT: 0, mvKey: '', doneAt: 0, conf: [], bad: false, pos: new Map(), joinedN: 0, pz: null, L: null, list: {}, listAt: 0, listBusy: false, thumbs: {}, gscroll: 0, rooms: null, roomsMeta: null, room: null, rthumbs: {}, pw: {} };
const JG_ROOMS_ON = false;   // private rooms switched off (owner, 2026-12-23, to save money): no tab, no list asked; the server says the same (ROOMS_OFF)
// the prints: the newest first. cols x rows is the cut (the server has the same numbers); the thumbnails are small copies for the list
const JG_PUZZLES = [
  { id: 'mt', pic: { id: 'mt', src: 'img/ch10/mau-thuong-ngan.jpg', w: 2100, h: 2700, vi: 'Mẫu Thượng Ngàn', en: 'The Mother Goddess of the Mountains' }, thumb: 'img/ch10/thumb-mt.jpg', cols: 42, rows: 54 },
  { id: 'bn', pic: { id: 'bn', src: 'img/ch10/ba-nguyet.jpg', w: 2050, h: 2750, vi: 'Bà Nguyệt', en: 'Lady Moon' }, thumb: 'img/ch10/thumb-bn.jpg', cols: 41, rows: 55 },
  { id: 'mu', pic: { id: 'mu', src: 'img/ch10/dao-muong.jpg', w: 2050, h: 2750, vi: 'Đào mương chống hạn', en: 'Digging Ditches Against Drought' }, thumb: 'img/ch10/thumb-mu.jpg', cols: 41, rows: 55 },
  { id: 'lv', pic: { id: 'lv', src: 'img/ch10/luc-van-tien.jpg', w: 2050, h: 2750, vi: 'Lục Vân Tiên', en: 'Luc Van Tien' }, thumb: 'img/ch10/thumb-lv.jpg', cols: 41, rows: 55 },
  { id: 'tg', pic: { id: 'tg', src: 'img/ch10/thanh-giong.jpg', w: 2900, h: 1950, vi: 'Thánh Gióng', en: 'Saint Giong' }, thumb: 'img/ch10/thumb-tg.jpg', cols: 58, rows: 39 },
  { id: 'xc', pic: { id: 'xc', src: 'img/ch10/xuan-vung-cao.jpg', w: 2050, h: 2750, vi: 'Mùa xuân vùng cao', en: 'Spring in the Highlands' }, thumb: 'img/ch10/thumb-xc.jpg', cols: 41, rows: 55 },
  { id: 'tc', pic: { id: 'tc', src: 'img/ch10/tao-cong.jpg', w: 2000, h: 2750, vi: 'Táo Công', en: 'The Kitchen God' }, thumb: 'img/ch10/thumb-tc.jpg', cols: 40, rows: 55 },
  { id: 'bm', pic: { id: 'bm', src: 'img/ch10/bit-mat-bat-de.jpg', w: 3300, h: 2200, vi: 'Bịt mắt bắt dê', en: 'Blindfold Goat Catching' }, thumb: 'img/ch10/thumb-bm.jpg', cols: 66, rows: 44 },
  { id: 'nc', pic: { id: 'nc', src: 'img/ch10/nong-cu.jpg', w: 3050, h: 2450, vi: 'Dùng nông cụ cải tiến', en: 'Using Improved Farm Tools' }, thumb: 'img/ch10/thumb-nc.jpg', cols: 61, rows: 49 },
  { id: 'ot', pic: { id: 'ot', src: 'img/ch10/ong-to.jpg', w: 2050, h: 2750, vi: 'Ông Tơ', en: 'The Matchmaker' }, thumb: 'img/ch10/thumb-ot.jpg', cols: 41, rows: 55 },
  { id: 'cc', pic: { id: 'cc', src: 'img/ch10/choi-chim.jpg', w: 3200, h: 2000, vi: 'Chơi chim', en: 'Playing with Birds' }, thumb: 'img/ch10/thumb-cc.jpg', cols: 64, rows: 40 },
  { id: 'td', pic: { id: 'td', src: 'img/ch10/tran-hung-dao.jpg', w: 2800, h: 2000, vi: 'Trần Hưng Đạo', en: 'Tran Hung Dao' }, thumb: 'img/ch10/thumb-td.jpg', cols: 56, rows: 40 },
  { id: 'tb', pic: { id: 'tb', src: 'img/ch10/chim-cong.jpg', w: 2000, h: 2750, vi: 'Chim công thiên hạ thái bình', en: 'Peacock of Peace' }, thumb: 'img/ch10/thumb-tb.jpg', cols: 40, rows: 55 },
  { id: 'hb', after: 'nh', pic: { id: 'hb', src: 'img/ch10/hai-ba-trung.jpg', w: 3300, h: 2200, vi: 'Hai Bà Trưng ra trận', en: 'The Trung Sisters Ride to Battle' }, thumb: 'img/ch10/thumb-hb.jpg', cols: 66, rows: 44 },   // appears in the list only once Ngũ hổ is finished (owner, 2026-11-07)
  { id: 'nh', pic: { id: 'nh', src: 'img/ch10/ngu-ho.jpg', w: 2250, h: 2800, vi: 'Ngũ hổ', en: 'Five Tigers' }, thumb: 'img/ch10/thumb-nh.jpg', cols: 45, rows: 56 },
  { id: 'lo', after: 'ly', pic: { id: 'lo', src: 'img/ch10/dan-lon-am-duong.jpg', w: 3400, h: 2200, vi: 'Đàn lợn âm dương', en: 'Yin-Yang Pigs' }, thumb: 'img/ch10/thumb-lo.jpg', cols: 68, rows: 44 },   // appears in the list only once Lý ngư vọng nguyệt is finished (owner, 2026-10-27)
  { id: 'ly', after: 'lh', pic: { id: 'ly', src: 'img/ch10/ly-ngu-vong-nguyet.jpg', w: 2050, h: 3650, vi: 'Lý ngư vọng nguyệt', en: 'Carp Gazing at the Moon' }, thumb: 'img/ch10/thumb-ly.jpg', cols: 41, rows: 73 },   // tall print; appears in the list only once Lễ hội đầu xuân is finished (owner, 2026-10-25)
  { id: 'lh', hideMin: 10, pic: { id: 'lh', src: 'img/ch10/le-hoi-dau-xuan.jpg', w: 3650, h: 2050, vi: 'Lễ hội đầu xuân', en: 'Spring Festival' }, thumb: 'img/ch10/thumb-lh.jpg', cols: 73, rows: 41 },   // opened 2026-10-24 (owner: "sao tranh mới vẫn chưa thấy lên")
  { id: 'dg', pic: { id: 'dg', src: 'img/ch10/dan-ga-me-con-2.jpg', w: 3300, h: 2324, vi: 'Đàn gà mẹ con', en: 'Mother Hen and Chicks' }, thumb: 'img/ch10/thumb-dg2.jpg', cols: 65, rows: 46 },
  { id: 'vq', pic: { id: 'vq', src: 'img/ch10/vinh-quy-bai-to.jpg', w: 4047, h: 2493, vi: 'Vinh quy bái tổ', en: 'Returning in Glory' }, thumb: 'img/ch10/thumb-vq.jpg', cols: 57, rows: 35 },
  { id: 'dcm', pic: { id: 'dcm', src: 'img/ch10/dam-cuoi-chuot.jpg', w: 3200, h: 2204, vi: 'Đám cưới chuột', en: 'The Mice’s Wedding' }, thumb: 'img/ch10/thumb-dcm.jpg', cols: 40, rows: 25 },
];
for (let k = JG_PUZZLES.length - 1; k >= 0; k--) if (JG_PUZZLES[k].hidden) JG_PUZZLES.splice(k, 1);
const jgLevel = pz => ({ pic: pz.pic, tier: 3, cols: pz.cols, rows: pz.rows, big: true });
const JG_STRIP = 50, JG_COIN = 10;

// background track of the prints (owner's own song legacy.mp3, 2026-10-28: "cho bài này loop trong ghép tranh làm nhạc nền"): loops while a print is open. A streamed <audio> element (an AudioBuffer of 3 minutes would cost ~65 MB), 80 kbps, fetched only when chapter X opens. The global sound switch rules it (muted = paused); the game's own songs stay off (AU.setQuiet)
const JG_MUSIC_ON = false;   // owner, 2026-11-02: "tắt cái nhạc đi"; set true to bring the track back
const JG_MUSIC = { el: null, want: false };
function jgMusic(on) {
  const M = JG_MUSIC; M.want = on;
  if (on && !M.el) { try { M.el = new Audio('audio/nhac-nen-ghep-tranh.mp3'); M.el.loop = true; M.el.preload = 'auto'; } catch (e) { M.el = null; } }
  if (!M.el) return;
  if (on) { M.el.volume = .45; if (AU.isMuted()) { M.el.pause(); return; } const p = M.el.play(); if (p && p.catch) p.catch(() => {}); } else M.el.pause();
}
document.addEventListener('visibilitychange', () => { const M = JG_MUSIC; if (!M.el) return; if (document.hidden) M.el.pause(); else if (M.want && !AU.isMuted()) { const p = M.el.play(); if (p && p.catch) p.catch(() => {}); } });
// a tap before the browser allows sound: try again on the first touch
document.addEventListener('pointerdown', () => { const M = JG_MUSIC; if (M.want && M.el && M.el.paused && !document.hidden && !AU.isMuted()) { const p = M.el.play(); if (p && p.catch) p.catch(() => {}); } });
function startJG() {
  trackEnter('chuong-10'); AU.init(); AU.setQuiet(true);   // the game's own songs stay off in the prints (one looping track plays instead, jgMusic)
  hideChapterHuds(); jgMusic(JG_MUSIC_ON);
  S.chapter = 10; S.mode = 'jgplay';
  PAPER = getPaper('yellow'); document.documentElement.style.setProperty('--paper', PAPERS.yellow.css);
  for (const id of ['#album', '#end', '#title', '#chapters', '#hud', '#abil', '#pad']) $(id).hidden = true;
  Object.assign(JG, { pz: null, L: null, G: null, welcome: null, id: null, players: [], conn: 'connecting', ui: null, board: null, tray: false, flash: null, conf: [], bad: false, gscroll: 0, gvel: 0, tab: 'chung', room: null });
  JG.chat.clear(); JG.emo.clear(); hlChatClose(); HL_CHAT_NET = null; JG_NET.close(); jgrClose();
  for (const pz of JG_PUZZLES) if (!JG.thumbs[pz.id]) { const im = new Image(); im.onload = () => { JG.thumbs[pz.id] = im; }; im.src = pz.thumb; }
  jgListAsk(true);
}
// one print: its picture, then its own server object (?p=)
function jgOpen(pz) {
  const me = hsMine(), look = { role: me.role, age: me.age, body: me.body, fur: me.fur, robe: me.robe, skirt: me.skirt, pants: me.pants, top: me.top };
  JG.room = null;
  Object.assign(JG, { pz, L: jgLevel(pz), G: null, im: null, welcome: null, id: null, players: [], conn: 'connecting', ui: null, board: null, tray: false, flash: null, conf: [], bad: false });
  JG.chat.clear(); JG.emo.clear(); hlChatClose(); HL_CHAT_NET = JG_NET;
  c9Img(pz.pic, im => { if (JG.pz === pz) { JG.im = im; jgBuild(); } });
  JG_NET.open({ t: 'hello', dev: p4Device(), name: hsName(me), look, ...(pz.room ? { pw: pz.pw || '' } : {}) }, jgMsg, s => {
    JG.conn = s;
    if (JG.pz !== pz) return;
    if (s === 'newpic') setTimeout(jgReopenRoom, 600);
    else if (s === 'hidden') { toast(lg('Tranh này đang chờ admin xem xét', 'This picture is waiting for the admin'), 3.4); jgBack(); }
    else if (s === 'deleted') { toast(lg('Phòng đã bị xóa', 'The room was deleted'), 3); jgBack(); }
    else if (s === 'idle') { toast(lg('Bạn nghỉ lâu nên phòng đã ngắt kết nối. Bấm vào phòng để vào lại nhé', 'You were away a while, so the room let go. Tap the room to come back'), 4); jgBack(); }
    else if (s === 'kicked') { toast(lg('Chủ phòng đã mời bạn ra khỏi phòng', 'The owner removed you from the room'), 3.4); jgBack(); }
    else if (s === 'wrongpass' || s === 'tries') { toast(lg('Không vào được phòng (mật khẩu)', 'Could not enter the room (password)'), 3); jgBack(); }
  }, pz.room ? { room: pz.room } : pz.id);
}
// back to the list of prints
function jgBack() { hlChatClose(); HL_CHAT_NET = null; JG_NET.close(); jgrClose(); Object.assign(JG, { room: null, pz: null, L: null, G: null, im: null, welcome: null, id: null, players: [], ui: null, board: null, tray: false, conf: [], bad: false }); JG.chat.clear(); JG.emo.clear(); jgListAsk(true); }
function jgLeave() { hlChatClose(); HL_CHAT_NET = null; JG_NET.close(); jgrClose(); showChapters(); }
// "106 người · 15 giờ 4 phút": how many people put the print together and how long it took
function jgDur(ms) {
  const m = Math.max(1, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
  return d ? `${d} ${lg('ngày', 'd')} ${h} ${lg('giờ', 'h')}` : h ? `${h} ${lg('giờ', 'h')} ${mi} ${lg('phút', 'min')}` : `${m} ${lg('phút', 'min')}`;
}
function jgStats(info, fin) {
  const a = []; if (info.players) a.push(`${info.players} ${lg('người ghép', 'players')}`); if (fin && info.took > 0) a.push(jgDur(info.took));
  return a.join(' · ');
}
// a print with `after` shows only once that print is finished (the list numbers say so)
const jgFin = info => !!(info && (info.done || info.archive || (info.left === 0 && info.joined > 0)));
const jgPeek = () => location.search.indexOf('xemly') >= 0;   // ?xemly: the owner's way to see a print that waits for another (any host)
// a print with `hideMin` disappears from the list that many minutes after it was finished (the list gives since + took = the finishing time)
const jgGone = pz => { const i = JG.list && JG.list[pz.id]; return !!(pz.hideMin && !jgPeek() && i && i.done && i.since && i.took > 0 && Date.now() - (i.since + i.took) > pz.hideMin * 60000); };
const jgShown = () => JG_PUZZLES.filter(pz => !jgGone(pz) && (!pz.after || jgPeek() || jgFin(JG.list && JG.list[pz.after])));
function jgListAsk(force) {
  if (JG.listBusy || (!force && Date.now() - JG.listAt < 60000)) return; JG.listBusy = true; JG.listAt = Date.now();
  const rooms = !JG_ROOMS_ON ? null : fetch(JG_BASE + '/jgr/list?dev=' + encodeURIComponent(p4Device())).then(r => r.json()).then(j => { if (j && j.rooms) { JG.rooms = j.rooms; JG.roomsMeta = { canCreate: !!j.canCreate, total: j.total || 0 }; jgrThumbs(); } }).catch(() => {});
  const prints = fetch(JG_LIST_URL).then(r => r.json()).then(j => { if (j && j.puzzles) JG.list = j.puzzles; }).catch(() => {});
  Promise.all([rooms, prints]).then(() => { JG.listBusy = false; });
}

// the engine's view of the network: what to tell the server, the name tags
const JG_API = {
  poke(grp) { if (JG.pokeAt && JG.t - JG.pokeAt < 2) return; JG.pokeAt = JG.t; JG_NET.send({ t: 'poke', g: grp.id }); },
  lift(grp) { JG_NET.send({ t: 'lift', g: grp.id }); JG.mvT = 0; JG.mvKey = ''; },
  drop(grp) { JG_NET.send({ t: 'drop', g: grp.id, x: c9R1(grp.x), y: c9R1(grp.y), a: Math.round(grp.a * 1000) / 1000 }); },
  tick(G, dt) {
    const h = G.held; if (!h) { JG.mvT = 0; return; }
    JG.mvT += dt; if (JG.mvT < (JG.players.length <= 1 ? 10 : .1)) return;   // alone in the room nobody sees the carried piece: only a sign of life every 10 s (the server lets go of a piece held 40 s without one); each message is billed
    const key = c9R1(h.x) + ',' + c9R1(h.y) + ',' + Math.round(h.a * 1000);
    if (key !== JG.mvKey || JG.mvT > 3) { JG.mvKey = key; JG.mvT = 0; JG_NET.send({ t: 'move', g: h.id, x: c9R1(h.x), y: c9R1(h.y), a: Math.round(h.a * 1000) / 1000 }); } else JG.mvT = .1;
  },
  tag(g, id, x, y) {
    const p = JG.players.find(q => q.id === id); if (!p) return;
    const label = p.name; g.font = `700 10.5px ${hlSans}`; const w = Math.min(120, g.measureText(label).width + 12);
    g.globalAlpha = .92; hlPlate(g, x - w / 2, y - 9, w, 18, '#f2ecde', HL_INK, 7); g.globalAlpha = 1; hlText(g, label, x, y + 1, 10.5, { f: hlSans, w: 700, o: false });
  },
};

function jgBuild() {
  const w = JG.welcome; if (!JG.im || !w) return;
  const old = JG.G, W = cv.width / DPR, H = cv.height / DPR - JG.st, G = c9MakeGame(JG.L, JG.im, W, H, w.seed);
  G.net = JG_API; JG.bad = !c9NetRestore(G, w.groups, w.holds, w.done);
  if (old && old.seed === G.seed && !w.fresh) { G.cam.x = old.cam.x; G.cam.y = old.cam.y; G.cam.z = old.cam.z; c9ClampCam(G); }
  JG.G = G; JG.mvT = 0; JG.mvKey = '';
}

/* ---------- messages from the server ---------- */
function jgMsg(m) {
  const G = JG.G;
  if (m.t === 'welcome') {
    if (m.room && JG.pz && JG.pz.room && m.room.ver !== JG.pz.ver) { setTimeout(jgReopenRoom, 100); return; }   // the picture changed while this page was opening it
    JG.id = m.id; JG.players = m.players; JG.welcome = m; JG.conn = 'up'; if (m.room) JG.room = Object.assign(JG.room || {}, m.room); jgBuild();
  }
  else if (m.t === 'room') { if (JG.room) JG.room.locked = !!m.locked; }
  else if (m.t === 'players') JG.players = m.players;
  else if (!G) return;
  else if (m.t === 'lift') { if (m.by !== JG.id) c9NetLift(G, m.g, m.by); }
  else if (m.t === 'report') JG.note = { t0: JG.t, s: m.ok ? lg('Đã gửi báo cáo. Cảm ơn bạn!', 'Report sent. Thank you!') : ({ new: lg('Bạn cần ghép được ít nhất 3 mảnh mới báo cáo được', 'Join at least 3 pieces before you can report'), dup: lg('Bạn đã báo cáo người này rồi', 'You already reported this player'), limit: lg('Hôm nay bạn đã báo cáo đủ 5 người', 'You have reported 5 players today'), self: lg('Không báo cáo được người này', 'You can not report this player') }[m.err] || lg('Người này vừa rời đi', 'This player just left')) };
  else if (m.t === 'deny') { c9NetDeny(G, m.g);  if (m.lock) JG.note = { t0: JG.t, s: lg(`Mảnh này bạn vừa giữ lâu, nghỉ ${m.lock} giây nữa mới nhấc lại được`, `You held this one too long: wait ${m.lock} s to pick it up again`) }; }
  else if (m.t === 'nodrop') { const g = G.gm.get(m.g); if (g) { const c = c9Centroid(G, g); G.held = g; G.drag = null; g.tx = undefined; G.hl = c9Rot(-g.a, c[0] - g.x, c[1] - g.y); JG.note = { t0: JG.t, s: lg('Chưa đặt xuống được: bức lớn nhất đang đè lên mảnh khác. Dời sang chỗ trống rồi đặt', 'It can not be put down on other pieces: move it to a clear place first') }; } }
  else if (m.t === 'nudge') JG.nudge = { g: m.g, until: JG.t + (m.sec || 30) };
  else if (m.t === 'timeup') { JG.nudge = null; JG.note = { t0: JG.t, s: lg(`Hết giờ, mảnh đã được đặt xuống. ${m.sec || 90} giây nữa mới nhấc lại được`, `Time is up, the piece was put down. ${m.sec || 90} s before you can lift it again`) }; }
  else if (m.t === 'poked') JG.note = { t0: JG.t, s: lg('Đã nhắc bạn đó đặt mảnh xuống', 'Reminded them to put it down') };
  else if (m.t === 'poses') c9NetPoses(G, m.p);
  else if (m.t === 'drop') { const g = G.gm.get(m.g); if (!g || (m.n && g.pcs.length !== m.n)) { JG_NET.lost(); return; } c9NetDrop(G, m.g, m.x, m.y, m.a); if (m.back) JG.note = { t0: JG.t, s: lg('Hết 10 giây mà bức lớn nhất vẫn đè lên mảnh khác nên được trả về chỗ cũ', 'Ten seconds passed with the biggest picture still on other pieces, so it went back') }; }   // this screen joined differently from the server: reconnect and take the server's picture
  else if (m.t === 'join') {
    c9NetJoin(G, m);
    if (m.by === JG.id && m.paid) {
      SAVE4.money = Math.max(0, (SAVE4.money || 0) + JG_COIN); try { persist4(); } catch (e) {} JG_SAVE.pieces++; jgPersist();
      JG.flash = { n: (JG.flash && JG.t - JG.flash.t0 < 1.6 ? JG.flash.n : 0) + JG_COIN, t0: JG.t };
    }
  }
  else if (m.t === 'done') { G.done = true; G.win = 0; G.held = null; JG.doneAt = JG.t; AU.plop(); for (let k = 0; k < 70; k++) JG.conf.push({ x: Math.random() * G.lw, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 60, vy: 60 + Math.random() * 120, c: ['#a3332a', '#f2c640', '#2f6a4c', '#3f8a86', '#7b4aa8'][k % 5], r: 3 + Math.random() * 4, ph: Math.random() * 6 }); }
  else if (m.t === 'reset') { JG.welcome = Object.assign({}, m, { fresh: true }); JG.players = m.players || JG.players; jgBuild(); JG.conf = []; }
  else if (m.t === 'chat') { if (!HL.chatOff && typeof m.s === 'string') JG.chat.set(m.id, { s: m.s.slice(0, 40), t0: JG.t }); }
  else if (m.t === 'emote') { if (typeof m.k === 'number' && m.k >= 0 && m.k < 6) { JG.emo.set(m.id, { k: m.k, t0: JG.t }); if (m.id !== JG.id) AU.tap(); } }
  else if (m.t === 'board') JG.board = m;
}

/* ---------- update and drawing ---------- */
function updateJG(dt) {
  if (JG_MUSIC.el && JG_MUSIC.want) {   // the global sound switch: muted = no track at all (paused), unmuted = it goes on
    const m = AU.isMuted(), e = JG_MUSIC.el;
    if (m && !e.paused) e.pause(); else if (!m && e.paused && !document.hidden) { const p = e.play(); if (p && p.catch) p.catch(() => {}); }
  }
  JG.t += dt; JG.st = safeTop();
  if (!JG.pz) jgListAsk(false);
  if (!JG.pz && JG.gvel && !JG.drag) { JG.gscroll += JG.gvel * dt; JG.gvel *= Math.exp(-2.8 * dt); if (Math.abs(JG.gvel) < 8) JG.gvel = 0; }   // the glide after a flick
  if (JG.G) { c9Tick(JG.G, dt); JG.joinedN = JG.G.done ? JG.G.pieces.length : JG.G.pieces.length - JG.G.groups.length; }
  for (const p of JG.conf) { p.x += (p.vx + Math.sin(S.t * 3 + p.ph) * 24) * dt; p.y += p.vy * dt; } JG.conf = JG.conf.filter(p => p.y < (JG.G ? JG.G.lh : 800) + 30);
}
function jgZoomBtns(G) { const r = 20, x = G.lw - 30, b = G.lh - JG_STRIP - 10; return [{ k: 'in', t: '+' }, { k: 'out', t: '−' }, { k: 'fit', t: '⤢' }].map((q, i) => ({ ...q, x, y: b - r - (2 - i) * 52, r })); }
// the people, small, along the bottom: me first; what does not fit is a "+N"
function jgStrip(g, W, hh) {
  const y0 = hh - JG_STRIP; g.fillStyle = 'rgba(242,236,222,.92)'; g.fillRect(0, y0, W, JG_STRIP); g.fillStyle = HL_INK; g.fillRect(0, y0, W, 2);
  const list = JG.players.slice().sort((a, b) => (b.id === JG.id) - (a.id === JG.id)), sw = 50, cap = Math.max(1, Math.floor((W - 8) / sw)), show = list.length > cap ? list.slice(0, cap - 1) : list;
  JG.pos.clear();
  show.forEach((p, i) => {
    const cx = 4 + sw * i + sw / 2, base = y0 + 33, held = JG.G && JG.G.groups.some(q => q.by === p.id) || (p.id === JG.id && JG.G && JG.G.held);
    if (p.id === JG.id) { g.fillStyle = 'rgba(242,198,64,.5)'; g.fillRect(cx - sw / 2 + 2, y0 + 4, sw - 4, JG_STRIP - 6); }
    const em = JG.emo.get(p.id), ea = em ? JG.t - em.t0 : 99, hop = em && ea < HL_EMO_SEC && (em.k === 2 || em.k === 3 || em.k === 4) ? -Math.abs(Math.sin(JG.t * 9)) * 4 : 0;
    hlDrawFig(g, p, cx, base + hop, .2, 1, !!held, JG.t);
    let ns = 9; const label = p.name; g.font = `700 ${ns}px ${hlSans}`; while (ns > 6.5 && g.measureText(label).width > sw - 4) { ns -= .5; g.font = `700 ${ns}px ${hlSans}`; }
    hlText(g, label, cx, y0 + JG_STRIP - 7, ns, { f: hlSans, w: p.id === JG.id ? 900 : 700, o: false });
    if (held) { g.fillStyle = '#2f6a4c'; g.beginPath(); g.arc(cx + sw / 2 - 8, y0 + 9, 3.2, 0, 6.283); g.fill(); }
    JG.pos.set(p.id, { cx, top: y0 + 4 });
  });
  if (show.length < list.length) hlText(g, `+${list.length - show.length}`, 4 + sw * show.length + sw / 2, y0 + 26, 14, { w: 900, o: false });
}
function jgBubbles(g, W, hh) {
  if (HL.chatOff) return;
  const live = []; for (const [id, c] of JG.chat) { const age = JG.t - c.t0; if (age > HL_CHAT_SEC) { JG.chat.delete(id); continue; } const pos = JG.pos.get(id); if (pos) live.push({ c, pos, age }); }
  const size = 12, maxW = Math.min(150, W - 16); g.font = `600 ${size}px ${hlSans}`;
  for (const o of live) { let lines = hlWrap(g, o.c.s, maxW - 14, size, 600); if (lines.length > 3) lines = lines.slice(0, 3); o.lines = lines; o.w = Math.min(maxW, Math.max(...lines.map(l => g.measureText(l).width)) + 14); o.h = lines.length * (size + 3) + 10; o.x = Math.max(6, Math.min(W - o.w - 6, o.pos.cx - o.w / 2)); o.y = o.pos.top - o.h - 6; }
  const placed = [];
  for (const o of live.slice().sort((p, q) => p.pos.cx - q.pos.cx)) { for (let k = 0; k < 8; k++) { const hit = placed.find(p => o.x < p.x + p.w + 3 && p.x < o.x + o.w + 3 && o.y < p.y + p.h + 3 && p.y < o.y + o.h + 3); if (!hit) break; o.y = hit.y - o.h - 4; } placed.push(o); }
  live.sort((p, q) => q.age - p.age);
  for (const o of live) { const { x, y, w, h, pos, age } = o, tx = Math.max(x + 9, Math.min(x + w - 9, pos.cx)); g.globalAlpha = Math.min(1, (HL_CHAT_SEC - age) * 2, age * 6 + .2); hlPlate(g, x, y, w, h, '#ffffff', HL_INK, 8); g.beginPath(); g.moveTo(tx - 5, y + h - 1); g.lineTo(tx, y + h + 6); g.lineTo(tx + 5, y + h - 1); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2; g.strokeStyle = HL_INK; g.beginPath(); g.moveTo(tx - 5, y + h); g.lineTo(tx, y + h + 6); g.lineTo(tx + 5, y + h); g.stroke(); o.lines.forEach((l, i) => hlText(g, l, x + w / 2, y + 5 + size / 2 + i * (size + 3) + 1, size, { f: hlSans, w: 600, o: false })); g.globalAlpha = 1; }
  for (const [id, e] of JG.emo) {
    const age = JG.t - e.t0; if (age > HL_EMO_SEC) { JG.emo.delete(id); continue; } const pos = JG.pos.get(id); if (!pos) continue;
    const pop = Math.min(1, age * 8), r = 15 * (.6 + .4 * pop), cx = Math.max(20, Math.min(W - 20, pos.cx)), cy = pos.top - 18 - (JG.chat.has(id) ? 34 : 0);
    g.globalAlpha = Math.min(1, (HL_EMO_SEC - age) * 2); g.beginPath(); g.arc(cx, cy, r + 3, 0, 6.283); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = HL_INK; g.stroke(); hlEmoteFace(g, e.k, cx, cy, r - 1); g.globalAlpha = 1;
  }
}
function jgTray(g, W) {
  JG.trayBtns = []; if (!JG.tray) return;
  const n = 6, gap = 7, bs = Math.min(48, (W - 36 - gap * (n - 1)) / n), tw = bs * n + gap * (n - 1), x0 = (W - tw) / 2, y = 60, wait = performance.now() - HL.emoAt < 2200;
  hlPlate(g, x0 - 10, y - 4, tw + 20, bs + 30, '#f2ecde', HL_INK, 14);
  for (let k = 0; k < n; k++) {
    const x = x0 + k * (bs + gap); g.globalAlpha = wait ? .5 : 1; hlEmoteFace(g, k, x + bs / 2, y + bs / 2 - 2, bs / 2 - 3); g.globalAlpha = 1;
    hlText(g, HL_EMO_NAME[k], x + bs / 2, y + bs + 10, 10.5, { f: hlSans, w: 600, o: false });
    JG.trayBtns.push({ x: x - 2, y: y - 2, w: bs + 4, h: bs + 26, down: () => { if (performance.now() - HL.emoAt < 2200) return; HL.emoAt = performance.now(); JG_NET.send({ t: 'emote', k }); AU.pluck(88); } });
  }
}
function jgEye(g, cx, cy, on) {
  g.beginPath(); g.arc(cx, cy, 16, 0, 6.283); g.fillStyle = on ? '#f6e3a0' : '#f2ecde'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = HL_INK; g.stroke();
  g.beginPath(); g.ellipse(cx, cy, 9, 5.5, 0, 0, 6.283); g.stroke(); g.beginPath(); g.arc(cx, cy, 2.6, 0, 6.283); g.fillStyle = HL_INK; g.fill();
}
// RENAME (owner, 2026-10-24: "thêm tính năng đổi tên, đổi tên ở đây cũng đổi tên khắp nơi, kể cả chương 4"): it edits the one name of the game, the Hồ sơ name (dcc.hoso), exactly as the Hồ sơ tab saves it
// (clean, bad words refused, pushed to the server), so Hội Làng, the rich list of chương IV and every print use it; the open room is told ({t:'name'}) so the strip shows it at once.
let JG_REN_EL = null;
function jgRenameClose() { if (JG_REN_EL) { JG_REN_EL.remove(); JG_REN_EL = null; } }
function jgRenameOpen() {
  if (JG_REN_EL) { jgRenameClose(); return; }
  JG.ui = null;
  const el = document.createElement('div'), touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window), max = HS_NAME_MAX, cur = hsName(hsMine());
  el.style.cssText = 'position:fixed;left:0;right:0;' + (touch ? 'top:0;border-bottom:2px solid #1d1915;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;' : 'bottom:0;border-top:2px solid #1d1915;padding:8px 10px;') + 'z-index:60;background:#f2ecde;display:flex;gap:8px;align-items:center;font-family:inherit';
  el.innerHTML = '<input id="jgRenIn" type="text" maxlength="' + max + '" autocomplete="off" placeholder="' + lg('Tên mới (tối đa ' + max + ' chữ)', 'New name (up to ' + max + ' letters)') + '" style="flex:1;min-width:0;font-size:16px;padding:9px 11px;border:2px solid #1d1915;background:#fbf6ea;border-radius:6px"><button id="jgRenOk" style="font-size:15px;padding:9px 14px;border:2px solid #1d1915;background:#e9b9ae;border-radius:6px;font-weight:700">' + lg('Lưu', 'Save') + '</button><button id="jgRenNo" style="font-size:15px;padding:9px 12px;border:2px solid #1d1915;background:#f2ecde;border-radius:6px">' + lg('Thôi', 'Cancel') + '</button>';
  document.body.appendChild(el); JG_REN_EL = el;
  const inp = el.querySelector('#jgRenIn'); inp.value = cur; inp.focus(); inp.select();
  const save = () => {
    const v = inp.value.replace(/\s+/g, ' ').trim().slice(0, max);
    if (v.length < 2) { toast(lg('Tên phải có ít nhất 2 chữ.', 'A name needs at least 2 letters.'), 2.4); return; }
    if (p4HoaBad(v)) { toast(lg('Tên có chữ không đẹp, chọn tên khác nhé.', 'That name has a bad word, pick another.'), 2.8); return; }
    const old = hsGet('dcc.hoso', {}) || {}, d = hsClean({ ...hsMine(), name: v });
    hsSet('dcc.hoso', { ...d, id: old.id, shop: undefined, stats: undefined }); HS_FACE.clear();
    hsPush().catch(() => {}); JG_NET.send({ t: 'name', s: v });
    jgRenameClose(); toast(lg('Đã đổi tên thành ' + v + ' ở mọi nơi', 'Renamed to ' + v + ' everywhere'), 2.8);
  };
  el.querySelector('#jgRenOk').addEventListener('click', save); el.querySelector('#jgRenNo').addEventListener('click', jgRenameClose);
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') save(); else if (e.key === 'Escape') jgRenameClose(); });
}
function jgFlag(g, cx, cy) {
  g.beginPath(); g.arc(cx, cy, 16, 0, 6.283); g.fillStyle = '#f2ecde'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = HL_INK; g.stroke();
  g.beginPath(); g.moveTo(cx - 5, cy + 9); g.lineTo(cx - 5, cy - 9); g.stroke();
  g.beginPath(); g.moveTo(cx - 5, cy - 9); g.lineTo(cx + 8, cy - 5); g.lineTo(cx - 5, cy); g.closePath(); g.fillStyle = '#a3332a'; g.fill(); g.stroke();
}
// report a player (owner, 2026-10-24): the people in the room, tap one, confirm; three different networks reporting kicks the player for good (the server counts)
function jgReport(g, W, hh) {
  const w = Math.min(W - 20, 460), x = (W - w) / 2, y = 56, h = hh - y - JG_STRIP - 10, rowH = 34, sub = { f: hlSans, w: 600, o: false };
  g.fillStyle = 'rgba(29,25,21,.35)'; g.fillRect(0, 0, W, hh); hlPlate(g, x, y, w, h, '#f2ecde', HL_INK, 14);
  hlText(g, lg('Báo cáo người chơi', 'Report a player'), W / 2, y + 22, 17, { w: 900 });
  const close = () => { JG.ui = null; JG.repPick = null; };
  hlText(g, lg('‹ đóng', '‹ close'), x + w - 44, y + h - 14, 12, { f: hlSans, w: 700, o: false, c: '#a3332a' }); JG.btns.push({ x: x + w - 90, y: y + h - 30, w: 90, h: 30, down: close });
  if (JG.room && !JG.room.own && !JG.repPick) { hlText(g, lg('⚑ Tranh không phù hợp', '⚑ Inappropriate picture'), x + 14, y + h - 14, 12, { f: hlSans, w: 700, o: false, c: '#a3332a', a: 'left' }); JG.btns.push({ x: x + 6, y: y + h - 30, w: 190, h: 30, down: () => { close(); jgrReportPic(); } }); }
  const pk = JG.repPick;
  if (pk) {
    hlText(g, lg('Báo cáo "' + pk.name + '" vì gian lận?', 'Report "' + pk.name + '" for cheating?'), W / 2, y + 74, 14, { ...sub, w: 800 });
    hlText(g, lg('Nhiều người báo cáo thì người đó bị đuổi ra.', 'If enough players report someone, they are kicked out.'), W / 2, y + 108, 11, { ...sub, al: .85 });
    hlPlate(g, W / 2 - 112, y + 146, 104, 36, '#e9b9ae', HL_INK, 8); hlText(g, lg('Báo cáo', 'Report'), W / 2 - 60, y + 165, 14, { f: hlSans, w: 800, o: false, c: '#7d1f17' });
    JG.btns.push({ x: W / 2 - 112, y: y + 146, w: 104, h: 36, down: () => { JG_NET.send({ t: 'report', id: pk.id }); close(); } });
    hlPlate(g, W / 2 + 8, y + 146, 104, 36, '#f2ecde', HL_INK, 8); hlText(g, lg('Thôi', 'Cancel'), W / 2 + 60, y + 165, 14, { f: hlSans, w: 800, o: false });
    JG.btns.push({ x: W / 2 + 8, y: y + 146, w: 104, h: 36, down: () => { JG.repPick = null; } });
    return;
  }
  const others = JG.players.filter(p => p.id !== JG.id);
  hlText(g, others.length ? lg('Chạm vào tên người bạn nghi gian lận', 'Tap the name of the player you suspect') : lg('Chưa có ai khác trong phòng', 'Nobody else is in the room'), W / 2, y + 46, 12, { ...sub, al: .85 });
  const ly0 = y + 62, ly1 = y + h - 40, maxScroll = Math.max(0, others.length * rowH - (ly1 - ly0)); JG.bscroll = Math.max(0, Math.min(maxScroll, JG.bscroll)); JG.barea = { x, y: ly0, w, h: ly1 - ly0 };
  g.save(); g.beginPath(); g.rect(x + 2, ly0, w - 4, ly1 - ly0); g.clip();
  JG.repRows = [];
  others.forEach((p, i) => { const ry = ly0 + i * rowH - JG.bscroll; if (ry < ly0 - rowH || ry > ly1) return; hlPlate(g, x + 10, ry + 2, w - 20, rowH - 6, '#f6efdc', HL_INK, 7); hlText(g, p.name || '?', x + 24, ry + rowH / 2, 13, { ...sub, a: 'left', w: 700 }); hlText(g, '⚑', x + w - 28, ry + rowH / 2, 14, { ...sub, c: '#a3332a', w: 900 }); JG.repRows.push({ x: x + 10, y: Math.max(ry + 2, ly0), w: w - 20, h: Math.min(ry + rowH - 4, ly1) - Math.max(ry + 2, ly0), p }); });
  g.restore();
}
function jgBoard(g, W, hh) {
  const w = Math.min(W - 20, 560), x = (W - w) / 2, y = 56, h = hh - y - JG_STRIP - 10, rowH = 24;   // a tablet: the board stays a readable column in the middle, not the whole width (owner, 2026-10-20)
  g.fillStyle = 'rgba(29,25,21,.35)'; g.fillRect(0, 0, W, hh); hlPlate(g, x, y, w, h, '#f2ecde', HL_INK, 14);
  hlText(g, lg('Bảng xếp hạng · mọi lúc', 'Leaderboard · all time'), W / 2, y + 22, 17, { w: 900 });
  hlText(g, '‹ đóng', x + w - 44, y + h - 14, 12, { f: hlSans, w: 700, o: false, c: '#a3332a' }); JG.btns.push({ x: x + w - 90, y: y + h - 30, w: 90, h: 30, down: () => { JG.ui = null; } });
  hlText(g, lg('✎ Đổi tên', '✎ Rename'), x + 50, y + h - 14, 12, { f: hlSans, w: 700, o: false, c: '#2f6a4c' }); JG.btns.push({ x: x + 8, y: y + h - 30, w: 100, h: 30, down: () => jgRenameOpen() });
  const sub = { f: hlSans, w: 600, o: false }, b = JG.board;
  if (!b) { hlText(g, 'Đang tải…', W / 2, y + 90, 14, sub); return; }
  const hy = y + 50; hlText(g, 'Hạng', x + 14, hy, 11, { ...sub, a: 'left', w: 800 }); hlText(g, 'Tên', x + 56, hy, 11, { ...sub, a: 'left', w: 800 }); hlText(g, 'Số mảnh đã ghép', x + w - 14, hy, 11, { ...sub, a: 'right', w: 800 });
  const ly0 = hy + 12, ly1 = y + h - 66, maxScroll = Math.max(0, b.top.length * rowH - (ly1 - ly0)); JG.bscroll = Math.max(0, Math.min(maxScroll, JG.bscroll)); JG.barea = { x, y: ly0, w, h: ly1 - ly0 };
  g.save(); g.beginPath(); g.rect(x + 2, ly0, w - 4, ly1 - ly0); g.clip();
  const row = (ry, pos, n, m, me) => { if (me) { g.fillStyle = 'rgba(242,198,64,.5)'; g.fillRect(x + 6, ry - 12, w - 12, rowH - 2); } hlText(g, String(pos), x + 14, ry, 12.5, { ...sub, a: 'left', w: 800 }); hlText(g, n || '?', x + 56, ry, 12.5, { ...sub, a: 'left', w: me ? 900 : 600 }); hlText(g, String(m), x + w - 14, ry, 12.5, { ...sub, a: 'right', w: 800, c: '#2f6a4c' }); };
  b.top.forEach((u, i) => { const ry = hy + 24 + i * rowH - JG.bscroll; if (ry < ly0 - 6 || ry > ly1 + 14) return; row(ry, i + 1, u.n, u.m, u.me); });
  g.restore();
  if (maxScroll > 0) { const th = Math.max(24, (ly1 - ly0) * (ly1 - ly0) / (b.top.length * rowH)), ty = ly0 + (ly1 - ly0 - th) * JG.bscroll / maxScroll; g.fillStyle = 'rgba(29,25,21,.35)'; g.fillRect(x + w - 6, ty, 3, th); }
  const mi = b.top.findIndex(u => u.me), myRow = mi >= 0 ? hy + 24 + mi * rowH - JG.bscroll : null;
  if (b.me && b.me.m > 0 && (mi < 0 || myRow < ly0 || myRow > ly1)) row(ly1 + 14, b.me.pos || '–', 'Bạn', b.me.m, true);
  hlText(g, b.me && b.me.m > 0 ? `${b.total} người đã ghép được ít nhất 1 mảnh` : `Ghép được 1 mảnh là có tên trong bảng · ${b.total} người đã có`, W / 2, y + h - 56, 10.5, { ...sub, al: .75 });
  hlText(g, `Mỗi mảnh ghép thành công +${JG_COIN} đồng`, W / 2, y + h - 40, 10.5, { ...sub, al: .75 });
}

// the list: the private rooms on top (a button to make one, then the rooms), then the prints of the whole village. A card is a TAP (it opens on release if the finger did not drag),
// so a finger or the mouse can drag the list (owner, 2026-10-30: the list could not be scrolled, the press opened a print at once)
function jgGalItems() {
  const it = [], R = JG.rooms;
  if (JG.tab === 'tu') {   // the second tab: the rooms players made (owner, 2026-10-31)
    it.push({ k: 'create', h: 64 });
    if (R) for (const r of R) it.push({ k: 'room', h: 100, r });
    if (R && !R.length) it.push({ k: 'note', h: 56, s: lg('Chưa có phòng nào. Bạn hãy tạo phòng đầu tiên!', 'No rooms yet. Make the first one!') });
  } else for (const pz of jgShown()) it.push({ k: 'print', h: 132, pz });   // the first tab, the one that opens: the village prints
  return it;
}
function jgLock(g, cx, cy, k, col) {   // a small padlock
  g.save(); g.translate(cx, cy); g.scale(k, k); g.lineWidth = 2; g.strokeStyle = col; g.fillStyle = col;
  g.beginPath(); g.arc(0, -3, 4, Math.PI, 0); g.stroke(); g.fillRect(-6, -3, 12, 9); g.restore();
}
function jgrThumbs() { for (const r of JG.rooms || []) { const k = r.id + ':' + r.ver; if (JG.rthumbs[k] === undefined) { const im = new Image(); im.onload = () => { JG.rthumbs[k] = im; }; JG.rthumbs[k] = false; im.src = JG_BASE + '/jgr/thumb?r=' + r.id + '&v=' + r.ver; } } }
function jgGallery(g, W, hh) {
  g.fillStyle = 'rgba(242,236,222,.55)'; g.fillRect(0, 0, W, 56);
  hlText(g, '‹', 28, 28, 34, { w: 900 }); hlText(g, lg('Ghép Tranh', 'Print Puzzles'), 56, 28, 18, { w: 900, a: 'left' });
  const w = Math.min(W - 24, 540), x = (W - w) / 2, gap = 12, items = jgGalItems(), top = JG_ROOMS_ON ? 102 : 56; let endY = top + 10;
  for (const it of items) { it.y0 = endY; endY += it.h + gap; }
  const maxS = Math.max(0, endY - hh + 8), cl = Math.max(0, Math.min(maxS, JG.gscroll)); if (cl !== JG.gscroll) { JG.gscroll = cl; JG.gvel = 0; }
  g.save(); g.beginPath(); g.rect(0, top, W, hh - top); g.clip();
  for (const it of items) {
    const y = it.y0 - JG.gscroll, cardH = it.h; if (y > hh || y + cardH < top) continue;
    if (it.k === 'head') { hlText(g, it.s, x + 4, y + 18, 15, { w: 900, a: 'left' }); continue; }
    if (it.k === 'note') { hlText(g, it.s, x + w / 2, y + 28, 13, { f: hlSans, w: 700, o: false, al: .7 }); continue; }
    if (it.k === 'create') { jgCreateCard(g, x, y, w, cardH); continue; }
    if (it.k === 'room') { jgRoomCard(g, x, y, w, cardH, it.r); continue; }
    jgPrintCard(g, x, y, w, cardH, it.pz);
  }
  g.restore();
  if (!JG_ROOMS_ON) return;
  // the two tabs, pinned under the title bar (drawn last so no card shows through; the buttons are first in the list so they win over a card behind)
  g.fillStyle = 'rgba(242,236,222,.97)'; g.fillRect(0, 56, W, 46);
  const tw = (w - 8) / 2, nTu = JG.rooms ? ' (' + JG.rooms.length + ')' : '', tabs = [['chung', lg('Ghép tranh chung', 'Village prints')], ['tu', lg('Ghép tranh tự tạo', 'Your rooms') + nTu]];
  JG.btns.unshift({ x: 0, y: 56, w: W, h: 46, tap: () => {} });
  tabs.forEach(([k, s], i) => {
    const tx = x + i * (tw + 8), on = JG.tab === k; hlPlate(g, tx, 62, tw, 34, on ? '#e9d9a8' : '#f2ecde', HL_INK, 12);
    hlText(g, s, tx + tw / 2, 79, 13, { w: 900, al: on ? 1 : .6 });
    JG.btns.unshift({ x: tx, y: 62, w: tw, h: 34, tap: () => { if (JG.tab !== k) { JG.tab = k; JG.gscroll = 0; JG.gvel = 0; } } });
  });
}
function jgCreateCard(g, x, y, w, h) {
  const m = JG.roomsMeta, mine = (JG.rooms || []).find(r => r.mine && !r.done), can = !!(m && m.canCreate);
  hlPlate(g, x, y, w, h, can ? '#e9d9a8' : '#f2ecde', HL_INK, 14);
  if (!m) { hlText(g, lg('Đang tải…', 'Loading…'), x + w / 2, y + h / 2, 13, { f: hlSans, w: 700, o: false, al: .7 }); return; }
  if (can) {
    hlText(g, '＋', x + 30, y + h / 2, 30, { w: 900 }); hlText(g, lg('Tạo phòng ghép tranh của bạn', 'Make your own puzzle room'), x + 58, y + h / 2 - 8, 15.5, { w: 900, a: 'left' });
    hlText(g, lg('Tranh của bạn, mật khẩu của bạn, 100 đến 1000 mảnh', 'Your picture, your password, 100 to 1000 pieces'), x + 58, y + h / 2 + 13, 11, { f: hlSans, w: 600, o: false, a: 'left', al: .8 });
    JG.btns.push({ x, y: Math.max(56, y), w, h, tap: () => jgrCreateOpen() });
  } else {
    hlText(g, lg('Bạn đang có một phòng chưa ghép xong', 'You have a room that is not finished'), x + w / 2, y + h / 2 - 8, 13.5, { f: hlSans, w: 800, o: false });
    hlText(g, mine ? lg('"' + mine.name + '": ghép xong rồi bạn tạo được phòng mới', '"' + mine.name + '": finish it to make a new room') : '', x + w / 2, y + h / 2 + 13, 11, { f: hlSans, w: 600, o: false, al: .8 });
  }
}
function jgRoomCard(g, x, y, w, h, r) {
  hlPlate(g, x, y, w, h, r.mine ? '#f1e3b3' : '#f2ecde', HL_INK, 14);
  const im = JG.rthumbs[r.id + ':' + r.ver], th = 62, tw = Math.min(110, th * r.w / r.h), tx = x + 12, ty = y + (h - th) / 2;
  const ih = Math.min(th, tw * r.h / r.w), ix = tx + (110 - tw) / 2, iy = ty + (th - ih) / 2;
  if (im) g.drawImage(im, ix, iy, tw, ih); else { g.fillStyle = 'rgba(29,25,21,.12)'; g.fillRect(ix, iy, tw, ih); }
  g.lineWidth = 2; g.strokeStyle = HL_INK; g.strokeRect(ix, iy, tw, ih);
  const lx = tx + 110 + 12, lw = x + w - 14 - lx, sub = { f: hlSans, w: 700, o: false, a: 'left' }, total = r.cols * r.rows;
  let nm = r.name; g.font = `900 15px ${hlSans}`; while (nm.length > 3 && g.measureText(nm).width > lw - (r.locked ? 22 : 0)) nm = nm.slice(0, -2) + '…';
  hlText(g, nm, lx, y + 24, 15, { w: 900, a: 'left' });
  if (r.locked) jgLock(g, x + w - 24, y + 22, .9, r.mine ? '#2f6a4c' : '#a3332a');
  hlText(g, (r.mine ? lg('Phòng của bạn', 'Your room') : lg('Chủ phòng: ', 'Owner: ') + (r.ownerName || '?')) + ` · ${total} ${lg('mảnh', 'pieces')}`, lx, y + 44, 11.5, { ...sub, al: .85 });
  if (r.hidden) hlText(g, lg('Đang chờ admin xem xét (bị báo cáo)', 'Waiting for the admin (reported)'), lx, y + 66, 12, { ...sub, c: '#a3332a' });
  else if (r.done) hlText(g, lg('Đã ghép xong', 'Finished') + (r.took > 0 ? ' · ' + jgDur(r.took) : ''), lx, y + 66, 13, { ...sub, c: '#2f6a4c' });
  else {
    hlText(g, `${r.n || 0} ${lg('người đang ghép', 'joining now')} · ${jgDur(Math.max(60000, Date.now() - (r.since || r.created)))}`, lx, y + 66, 12, { ...sub, c: r.n ? '#a3332a' : HL_INK });
    const bw = Math.max(40, lw), pct = Math.max(0, Math.min(1, (r.joined || 0) / total)); g.fillStyle = 'rgba(29,25,21,.15)'; g.fillRect(lx, y + 77, bw, 7); g.fillStyle = '#2f6a4c'; g.fillRect(lx, y + 77, bw * pct, 7); g.lineWidth = 1.5; g.strokeStyle = HL_INK; g.strokeRect(lx, y + 77, bw, 7);
  }
  if (!r.mine && !r.hidden) {   // report the picture from the list: a locked room can not be entered (owner, 2026-10-31)
    const fx = x + w - 24, fy = y + 52; g.save(); g.translate(fx, fy); g.scale(.8, .8); g.lineWidth = 2.4; g.strokeStyle = HL_INK; g.fillStyle = '#a3332a'; g.beginPath(); g.moveTo(-6, 11); g.lineTo(-6, -11); g.stroke(); g.beginPath(); g.moveTo(-6, -11); g.lineTo(9, -6); g.lineTo(-6, -1); g.closePath(); g.fill(); g.stroke(); g.restore();
    JG.btns.push({ x: x + w - 46, y: Math.max(56, y + 34), w: 44, h: 36, tap: () => jgrReportPic(r.id, r.name) });
  }
  JG.btns.push({ x, y: Math.max(56, y), w, h, tap: () => jgOpenRoom(r) });
}
function jgPrintCard(g, x, y, w, cardH, pz) {
  const info = JG.list[pz.id], total = pz.cols * pz.rows, fin = !!(info && (info.done || info.archive || (info.left === 0 && info.joined > 0)));
  hlPlate(g, x, y, w, cardH, '#f2ecde', HL_INK, 14);
  const im = JG.thumbs[pz.id], tw0 = Math.min(170, w * .42), th = Math.min(tw0 * pz.pic.h / pz.pic.w, cardH - 16), tw = th * pz.pic.w / pz.pic.h, tx = x + 12, ty = y + (cardH - th) / 2;
  if (im) g.drawImage(im, tx, ty, tw, th); else { g.fillStyle = 'rgba(29,25,21,.12)'; g.fillRect(tx, ty, tw, th); }
  g.lineWidth = 2; g.strokeStyle = HL_INK; g.strokeRect(tx, ty, tw, th);
  const lx = tx + tw + 14, lw = x + w - 14 - lx, sub = { f: hlSans, w: 700, o: false, a: 'left' };
  hlText(g, lg(pz.pic.vi, pz.pic.en), lx, y + 30, lw < 170 ? 15.5 : 17, { w: 900, a: 'left' });
  hlText(g, `${total} ${lg('mảnh', 'pieces')}`, lx, y + 54, 13, sub);
  if (!info) hlText(g, lg('Đang tải…', 'Loading…'), lx, y + 78, 12.5, { ...sub, al: .7 });
  else if (fin) {   // finished: who and how long, one line each (no "finished" text: it overflowed the card on a phone)
    if (info.players) hlText(g, `${info.players} ${lg('người ghép', 'players')}`, lx, y + 82, 14, { ...sub, c: '#2f6a4c' });
    if (info.took > 0) hlText(g, jgDur(info.took), lx, y + 106, 14, { ...sub, c: HL_INK });
    else if (!info.players) hlText(g, lg('Đã ghép xong', 'Finished'), lx, y + 82, 13, { ...sub, c: '#2f6a4c' });
  } else {
    hlText(g, `${info.n || 0} ${lg('người đang ghép', 'joining now')}`, lx, y + 78, 12.5, { ...sub, c: '#a3332a' });
    const bw = Math.max(40, lw), pct = Math.max(0, Math.min(1, (info.joined || 0) / total)); g.fillStyle = 'rgba(29,25,21,.15)'; g.fillRect(lx, y + 92, bw, 8); g.fillStyle = '#2f6a4c'; g.fillRect(lx, y + 92, bw * pct, 8); g.lineWidth = 1.5; g.strokeStyle = HL_INK; g.strokeRect(lx, y + 92, bw, 8);
    hlText(g, `${info.joined || 0}/${total}` + (info.players ? ` · ${info.players} ${lg('người đã ghép', 'have joined in')}` : ''), lx, y + 114, 11, { ...sub, al: .75 });
  }
  JG.btns.push({ x, y: Math.max(56, y), w, h: cardH, tap: () => jgOpen(pz) });
}
// a private room: the password is asked first (the owner's device and an open room are not asked), the picture is fetched past the door, then the socket
async function jgOpenRoom(r, pw) {
  if (JG.opening) return;
  if (r.locked && !r.mine && pw == null) { if (JG.pw[r.id] != null) pw = JG.pw[r.id]; else { jgrAskPass(r); return; } }
  JG.opening = true; toast(lg('Đang mở phòng…', 'Opening the room…'), 1.6);
  const fin = () => { JG.opening = false; };
  let res; try { res = await fetch(JG_BASE + '/jgr/img?r=' + r.id + '&v=' + r.ver, { headers: { 'x-dev': p4Device(), 'x-pw': pw || '' } }); } catch (e) { fin(); toast(lg('Không kết nối được máy chủ', 'Can not reach the server'), 2.6); return; }
  if (!res.ok) {
    let j = {}; try { j = await res.json(); } catch (e) {} fin();
    if (j.code === 4010) { delete JG.pw[r.id]; toast(lg('Sai mật khẩu', 'Wrong password'), 2.4); jgrAskPass(r); }
    else if (j.code === 4007) toast(lg('Chủ phòng đã mời bạn ra khỏi phòng này', 'The owner removed you from this room'), 3.2);
    else if (j.code === 4012) toast(lg('Tranh này đang chờ admin xem xét', 'This picture is waiting for the admin'), 3.4);
    else if (j.code === 4011) toast(lg('Nhập sai nhiều lần, đợi ít phút nhé', 'Too many wrong tries, wait a few minutes'), 3.2);
    else toast(lg('Không mở được phòng', 'Could not open the room'), 2.6);
    return;
  }
  const url = URL.createObjectURL(await res.blob()); JG.pw[r.id] = pw || ''; fin();
  const pid = 'r' + r.id + 'v' + r.ver;
  jgOpen({ id: pid, room: r.id, pw: pw || '', ver: r.ver, pic: { id: pid, src: url, w: r.w, h: r.h, vi: r.name, en: r.name }, cols: r.cols, rows: r.rows });
  JG.room = { id: r.id, name: r.name, ownerName: r.ownerName, own: !!r.mine, locked: !!r.locked };
}
// the owner put in a new picture: everybody is sent out with 4008 and comes back to the new one
function jgReopenRoom() {
  const id = JG.room && JG.room.id, pw = id && JG.pw[id]; if (!id) return;
  fetch(JG_BASE + '/jgr/list?dev=' + encodeURIComponent(p4Device())).then(r => r.json()).then(j => { const r = (j.rooms || []).find(x => x.id === id); if (r) { JG.rooms = j.rooms; jgrThumbs(); jgOpenRoom(r, pw); } else jgBack(); }).catch(() => jgBack());
}
// the reminder to a player who carries a group somebody wants, and short notes
function jgHoldNote(g, W, G) {
  let line = null, big = false;
  if (JG.nudge) { if (!G || !G.held || G.held.id !== JG.nudge.g) JG.nudge = null; else { const left = Math.max(0, Math.ceil(JG.nudge.until - JG.t)); line = lg(`Có người đang chờ mảnh này, đừng giữ lâu quá nhé! Đặt xuống trong ${left} giây.`, `Someone is waiting for this piece: do not hold it long! Put it down within ${left} s.`); big = true; } }
  if (!line && JG.note && JG.t - JG.note.t0 < 3.5) line = JG.note.s;
  if (!line) return;
  const w = Math.min(W - 24, 440), x = (W - w) / 2, y = 62, h = big ? 54 : 40;
  hlPlate(g, x, y, w, h, big ? '#fbe3d2' : '#f2ecde', big ? '#a3332a' : HL_INK, 12);
  const words = line.split(' '), lines = [''];
  for (const wd of words) { const t = (lines[lines.length - 1] + ' ' + wd).trim(); if (t.length > (W < 420 ? 34 : 50) && lines[lines.length - 1]) lines.push(wd); else lines[lines.length - 1] = t; }
  lines.slice(0, 2).forEach((s, k, a) => hlText(g, s, W / 2, y + h / 2 + (k - (a.length - 1) / 2) * 17, 13.5, { f: hlSans, w: 700, o: false, c: big ? '#a3332a' : HL_INK }));
}
function renderJG() {
  const W = cv.width / DPR, H = cv.height / DPR, st = JG.st = safeTop(), g = ctx, hh = H - st, G = JG.G;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAPERS.yellow.base; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (let px = 0; px < W; px += PAPER.width) g.drawImage(PAPER, px, 0, PAPER.width, Math.max(H, PAPER.height));
  g.save(); g.translate(0, st); JG.btns = [];
  if (!JG.pz) { jgGallery(g, W, hh); g.restore(); return; }
  const L = JG.L, up = JG.conn === 'up';
  if (G) { c9Draw(G, g, W, hh); c9DrawTurnBtn(G, g); }
  // the top bar: back, the title and how far the print is, then four round buttons (sample, face, chat, cup)
  g.fillStyle = 'rgba(242,236,222,.55)'; g.fillRect(0, 0, W, 56);
  hlText(g, '‹', 28, 28, 34, { w: 900 }); let ttl = lg(L.pic.vi, L.pic.en); if (JG.room) { const lim = Math.max(80, W - 56 - 250); g.font = `900 16px ${hlSans}`; while (ttl.length > 3 && g.measureText(ttl).width > lim) ttl = ttl.slice(0, -2) + '…'; }
  hlText(g, ttl, 56, 20, 16, { w: 900, a: 'left' });
  hlText(g, G ? `${JG.joinedN}/${L.cols * L.rows} · ${JG.players.length} ${lg('người', 'people')}` : '', 56, 41, 11, { f: hlSans, w: 600, o: false, al: .8, a: 'left' });
  const cy = 28, X = [W - 20, W - 56, W - 92, W - 128, W - 164];
  if (G) { jgEye(g, X[4], cy, !!G.sv); JG.btns.push({ x: X[4] - 18, y: cy - 19, w: 36, h: 38, down: () => { c9SvToggle(G); } }); }
  if (up) { hlEmoteFace(g, 4, X[3], cy, 16); JG.btns.push({ x: X[3] - 18, y: cy - 19, w: 36, h: 38, down: () => { JG.tray = !JG.tray; } }); hlChatIcon(g, X[2], cy, HL.chatOff); JG.btns.push({ x: X[2] - 18, y: cy - 19, w: 36, h: 38, down: () => hlChatOpen() }); jgFlag(g, X[1], cy); JG.btns.push({ x: X[1] - 18, y: cy - 19, w: 36, h: 38, down: () => { JG.ui = 'report'; JG.repPick = null; JG.bscroll = 0; } }); }
  if (JG.room && JG.room.own && up) { jgGear(g, W - 200, cy); JG.btns.push({ x: W - 218, y: cy - 19, w: 36, h: 38, down: () => jgrManageOpen() }); }
  if (JG.room && !JG.room.own && up) {   // report this picture: a little red flag, only in somebody else's room (owner, 2026-10-31)
    const fx = W - 200; g.save(); g.translate(fx, cy); g.lineWidth = 2.4; g.strokeStyle = HL_INK; g.fillStyle = '#a3332a'; g.beginPath(); g.moveTo(-6, 11); g.lineTo(-6, -11); g.stroke(); g.beginPath(); g.moveTo(-6, -11); g.lineTo(9, -6); g.lineTo(-6, -1); g.closePath(); g.fill(); g.stroke(); g.restore();
    JG.btns.push({ x: fx - 18, y: cy - 19, w: 36, h: 38, down: () => jgrReportPic() });
  }
  hlTrophy(g, X[0], cy); JG.btns.push({ x: X[0] - 18, y: cy - 19, w: 36, h: 38, down: () => { JG.ui = 'board'; JG.bscroll = 0; JG_NET.send({ t: 'board' }); } });
  if (!G) {
    hlText(g, JG.bad ? 'Bức tranh bị lỗi, hãy tải lại trang' : JG.conn === 'blocked' ? lg('Máy bạn tạm bị chặn vì bấm quá nhanh. Đợi ít phút rồi vào lại nhé.', 'Your device is blocked for a while for tapping too fast. Come back in a few minutes.') : JG.conn === 'reported' ? lg('Bạn đã bị nhiều người chơi báo cáo nên không vào lại được nữa.', 'Several players reported you, so you can not come back.') : JG.conn === 'crowded' ? lg('Có quá nhiều máy cùng mạng với bạn đang mở bức tranh. Đóng bớt rồi vào lại nhé.', 'Too many devices on your network have the print open. Close some and come back.') : JG.conn === 'replaced' ? lg('Bức tranh đang mở ở một cửa sổ khác của bạn. Đóng bên kia rồi vào lại.', 'The print is open in another window of yours. Close it and come back.') : JG.conn === 'newpic' ? lg('Chủ phòng vừa đổi tranh, đang mở lại…', 'The owner changed the picture, reopening…') : JG.conn === 'down' ? lg('Mất kết nối, đang nối lại…', 'Connection lost, reconnecting…') : lg('Đang mở bức tranh chung…', 'Opening the shared print…'), W / 2, hh / 2, 18);
  } else {
    if (!G.sv) for (const b of jgZoomBtns(G)) { g.lineWidth = 2.4; g.strokeStyle = HL_INK; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283); g.fillStyle = '#f2ecde'; g.fill(); g.stroke(); hlText(g, b.t, b.x, b.y + 1, b.k === 'fit' ? 15 : 22, { f: "'Inter', system-ui, sans-serif", w: 800, o: false }); }
    if (G.done) {
      const w = Math.min(340, W - 28), x = (W - w) / 2, h = 96, y = hh - JG_STRIP - h - 10, a = Math.min(1, G.win * 2);
      g.globalAlpha = a; hlPlate(g, x, y, w, h, '#f2ecde', HL_INK, 16);
      hlText(g, lg('Cả làng ghép xong rồi!', 'Everyone finished it!'), W / 2, y + 30, 21, { w: 900, c: '#a3332a', o: false });
      hlText(g, lg('Bức tranh này đã hoàn thành', 'This print is finished'), W / 2, y + 62, 13, { f: hlSans, w: 600, o: false });
      g.globalAlpha = 1;
      for (const p of JG.conf) { g.fillStyle = p.c; g.fillRect(p.x, p.y, p.r, p.r * 1.6); }
    }
  }
  if (up) jgStrip(g, W, hh);
  jgBubbles(g, W, hh);
  jgHoldNote(g, W, G);
  if (JG.flash && JG.t - JG.flash.t0 < 1.6) { const k = (JG.t - JG.flash.t0) / 1.6; g.globalAlpha = Math.min(1, (1 - k) * 2); hlText(g, `+${JG.flash.n} đồng`, W / 2, hh - JG_STRIP - 18 - k * 40, 22, { w: 900, c: '#2f6a4c' }); g.globalAlpha = 1; }
  jgTray(g, W);
  if (JG.ui === 'board') jgBoard(g, W, hh);
  else if (JG.ui === 'report') jgReport(g, W, hh);
  g.restore();
}

/* ---------- input ---------- */
function jgPos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top - JG.st]; }
const jgIn = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
function jgDown(e) {
  if (S.mode !== 'jgplay') return; JG.touch = e.pointerType !== 'mouse'; const [x, y] = jgPos(e), G = JG.G;
  if (x < 52 && y < 56) { if (JG.ui) JG.ui = null; else if (JG.pz) jgBack(); else jgLeave(); return; }
  if (JG.tray) { const tb = JG.trayBtns.find(b => jgIn(b, x, y)); JG.tray = false; if (tb) tb.down(e); return; }
  for (const b of JG.btns) if (jgIn(b, x, y)) { if (b.tap) { capturePointer(e); JG.gvel = 0; JG.drag = { y, s: JG.gscroll, gal: true, tap: b, moved: false, smp: [[performance.now(), y]] }; return; } b.down(e); return; }
  if (!JG.pz) { capturePointer(e); JG.gvel = 0; JG.drag = { y, s: JG.gscroll, gal: true, moved: false, smp: [[performance.now(), y]] }; return; }
  if (JG.ui === 'board' || JG.ui === 'report') { if (JG.barea && jgIn(JG.barea, x, y)) JG.drag = { y, x, s: JG.bscroll, rep: JG.ui === 'report', moved: false }; else { JG.ui = null; JG.repPick = null; } return; }
  if (!G) return;
  if (G.sv) { capturePointer(e); c9SvDown(G, x, y, e); return; }   // the sample print is open: it takes the pointer
  if (y > G.lh - JG_STRIP) return;
  for (const b of jgZoomBtns(G)) if (Math.hypot(x - b.x, y - b.y) < b.r + 6) { if (b.k === 'in') c9Zoom(G, 1.5, G.lw / 2, (G.lh + G.top) / 2); else if (b.k === 'out') c9Zoom(G, 1 / 1.5, G.lw / 2, (G.lh + G.top) / 2); else { G.cam.z = G.zmin; c9ClampCam(G); } return; }
  if (y < 56) return;
  capturePointer(e); c9Down(G, x, y, e, () => {});
}
function jgMove(e) {
  if (S.mode !== 'jgplay') return; const [x, y] = jgPos(e);
  if (JG.drag) { if (Math.abs(y - JG.drag.y) > 6) JG.drag.moved = true; if (JG.drag.smp) { const now = performance.now(); JG.drag.smp.push([now, y]); while (JG.drag.smp.length > 2 && now - JG.drag.smp[0][0] > 120) JG.drag.smp.shift(); } if (JG.drag.gal) JG.gscroll = JG.drag.s - (y - JG.drag.y); else JG.bscroll = JG.drag.s - (y - JG.drag.y); return; }
  if (JG.G && JG.G.sv && !JG.ui) { c9SvMove(JG.G, x, y, e); return; }
  if (!JG.G || JG.ui) return; c9Move(JG.G, x, y, e); cv.style.cursor = JG.G.held ? 'grabbing' : JG.G.hover ? 'grab' : '';
}
function jgUp(e) { if (S.mode !== 'jgplay') return; if (JG.drag) { const d = JG.drag; JG.drag = null; if (d.tap && !d.moved) { d.tap.tap(); return; }
    /* let go while moving: the list glides on and slows down */ if (d.gal && d.moved && d.smp && d.smp.length > 1) { const a0 = d.smp[0], b0 = d.smp[d.smp.length - 1], dtm = (b0[0] - a0[0]) / 1000; if (dtm > .01 && performance.now() - b0[0] < 90) JG.gvel = Math.max(-4500, Math.min(4500, -(b0[1] - a0[1]) / dtm)); }  if (d.rep && !d.moved && JG.ui === 'report') { const r = (JG.repRows || []).find(r => jgIn(r, d.x, d.y)); if (r) JG.repPick = { id: r.p.id, name: r.p.name || '?' }; } return; } if (!JG.G || JG.ui) return; const [x, y] = jgPos(e); if (JG.G.sv) { c9SvUp(JG.G, x, y, e); return; } c9PtrUp(JG.G, x, y, e, () => {}); }
cv.addEventListener('contextmenu', e => { if (S.mode === 'jgplay') e.preventDefault(); });
cv.addEventListener('touchstart', e => { if (S.mode === 'jgplay') { e.preventDefault(); const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur(); } }, { passive: false });   // no iPhone magnifier on a long press
cv.addEventListener('wheel', e => {
  if (S.mode !== 'jgplay') return; const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
  if (!JG.pz) { JG.gscroll += d; e.preventDefault(); return; }
  if (JG.ui === 'board' || JG.ui === 'report') { JG.bscroll += d; e.preventDefault(); return; }
  if (JG.G && JG.G.sv) { const [sx, sy] = jgPos(e); c9SvWheel(JG.G, d, sx, sy); e.preventDefault(); return; }
  if (!JG.G) return; const [x, y] = jgPos(e); c9Wheel(JG.G, d, x, y, e.ctrlKey); e.preventDefault();
}, { passive: false });
function jgKey(e) {
  if (S.mode !== 'jgplay') return;
  if (e.code === 'Escape') { if (jgrOpenNow()) jgrClose(); else if (JG.G && JG.G.sv) JG.G.sv = null; else if (JG.ui) JG.ui = null; else if (JG.pz) jgBack(); else jgLeave(); return; }
  const G = JG.G; if (!G) return;
  if (e.code === 'Equal' || e.code === 'NumpadAdd') { c9Zoom(G, 1.25, G.lw / 2, (G.lh + G.top) / 2); return; } if (e.code === 'Minus' || e.code === 'NumpadSubtract') { c9Zoom(G, .8, G.lw / 2, (G.lh + G.top) / 2); return; }
  const grp = G.held; if (!grp) return;
  if (e.code === 'KeyR' || e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); c9TurnSmooth(G, grp, (e.shiftKey || e.code === 'ArrowUp' ? -1 : 1) * C9_STEP, null, null); }
}

registerChapter({
  id: 10, modes: ['jgplay'],
  card: { num: lg('Chương X', 'Chapter X'), han: '共拼', name: lg('Ghép Tranh', 'Print Puzzles'), desc: lg('Cả làng cùng ghép những bức tranh Đông Hồ. Mỗi mảnh ghép thành công được 10 đồng.', 'The whole village puts Đông Hồ prints together. Every piece you join earns 10 đồng.'), bg: '#e0d6bd' },
  progress: () => '',
  hasProgress: () => JG_SAVE.pieces > 0,
  direct: startJG,
  album() {},
  hide() { jgMusic(false); jgRenameClose(); jgrClose(); if (JG_NET.wantOn) JG_NET.close(); cv.style.cursor = ''; },
  update: updateJG, render: renderJG, key: jgKey,
  pointer: { down: jgDown, move: jgMove, up: jgUp },
  next() { showChapters(); }, retry() { startJG(); },
});
