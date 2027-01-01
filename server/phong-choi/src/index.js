/* Phòng chơi chung của Đám Cưới Chuột (chương IX · Hội Làng), chạy trên Cloudflare Durable Objects.
   MỘT phòng cho tất cả (idFromName('v20'); đổi tên khi đổi giao thức để phòng cũ còn người ở lại chạy nốt mã cũ). Máy chủ giữ giờ chung, lịch các ván, người máy, kết quả, tiền cược và bảng xếp hạng;
   trình duyệt chỉ vẽ và gửi "tôi làm việc này lúc này".

   TIỀN (owner, 2026-10-19): mỗi người chơi trong ván bỏ STAKE đồng từ túi chương IV (người máy bỏ "ảo"), một người thắng ăn cả hũ
   = STAKE × số người trong ván; người thua mất STAKE; không ai thắng thì không ai mất gì. Trình duyệt tự cộng/trừ vào SAVE4.money
   theo kết quả (net) và báo `ok` (đủ tiền chơi) cho máy chủ; hết tiền thì không được xếp chỗ. Ai bỏ qua 2 ván liền thì nghỉ cho tới khi bấm "chơi tiếp".

   Vòng chơi (lặp mãi khi còn người trong phòng): thông báo (4 s, chốt danh sách) → chơi → kết quả (9 s) → ván sau, 11 trò xoay vòng:
     ten      đồng hồ chạy 0..3 s rồi bị che; bấm gần mốc 10,000 s nhất thắng.
     pomelo   quả bưởi treo dây rơi nhanh dần xuống đầu; bấm dừng gần đầu nhất mà chưa trúng thì thắng.
     tuong    "tượng gỗ": giữ để chạy khi mèo quay lưng, mèo quay lại thì thả ra; ai tới đích trước (không bị bắt) thắng.
     balloon  giữ để thổi bóng, thả ra để chốt; quả nào to nhất mà chưa nổ (cả phòng chung một ngưỡng nổ bí mật) thắng.
     minnum   mỗi người chọn một số, số trùng bị gạch, số nhỏ nhất không trùng thắng.
     lantern  đèn lồng đổi màu lúc bất ngờ; bấm nhanh nhất thắng, bấm sớm thì loại.
     boat     đua thuyền: bấm liên tục 10 s, nhiều lượt nhất thắng.
     hang     chọn 1 trong 3 hang, mèo vồ một hang (hay vồ hang đông); 5 vòng, người sống sót (bốc thăm nếu nhiều) thắng.
     giua     thanh trượt chạy qua lại, bấm dừng đúng vạch giữa.
     trong    nghe 4 nhịp trống rồi tự giữ nhịp, bấm đúng nhịp thứ 9.
     nho      nhớ chuỗi trống sáng lên rồi bấm lại đúng thứ tự; đúng nhiều nhất, nhanh nhất thắng.
   Người vào giữa ván chỉ xem. Cần ít nhất MINP (2) người thật đủ tiền cược, không có người máy; chưa đủ thì phòng chờ.

   Giao thức JSON qua WebSocket. client → server: hello {dev, name, look, ok}, bal {ok}, join, sync {c}, pong {s}, act {n, k, …}, board.
   server → client: welcome, players, round, in, prog, go, hole, result, stat, idle, board, sync, ping. */
import { DurableObject } from 'cloudflare:workers';
import { cleanChat, CHAT_GAP } from './chat.js';
export { JigsawV2, JigsawVQ, JigsawDG, JigsawDG3, JigsawLH, JigsawLY, JigsawLO, JigsawNH, JigsawHB, JigsawTB, JigsawTD, JigsawCC2, JigsawOT, JigsawNC, JigsawBM, JigsawTC, JigsawXC, JigsawTG, JigsawLV, JigsawMU, JigsawBN, JigsawMT } from './jigsaw.js';
export { JigsawRoom, JigsawReg } from './jigsawroom.js';
import { ROOMS_OFF } from './jigsawroom.js';
import { frozenJg, FROZEN_COUNT } from './frozen.js';

// Counts shown on the chapter cards are asked by every open page every 20 s. Each ask used to wake a Durable Object (billed while awake), so the
// answer is kept in this isolate for a while and shared by everyone asking meanwhile (2026-12-03, the Cloudflare bill).
const MEMO = new Map();
function memo(key, ttl, make) {
  const now = Date.now(), e = MEMO.get(key);
  if (e && now - e.at < ttl) return e.p;
  const p = make().catch(err => { if (MEMO.get(key) && MEMO.get(key).p === p) MEMO.delete(key); throw err; });
  MEMO.set(key, { at: now, p }); return p;
}
const ORIGIN_OK = /^(https:\/\/(www\.)?damcuoichuot\.com|dcc:\/\/localhost|http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?|null)$/;
const BAD = /(địt|đụ|lồn|buồi|cặc|đéo|đĩ |đỉ |fuck|shit|bitch|óc chó|chó đẻ|mẹ mày|con mẹ mày|bố mày)/i;
const BOT_NAMES = ['Tí', 'Tèo', 'Mít', 'Bơ', 'Nhím', 'Sóc', 'Cốm', 'Bống', 'Tũn', 'Xíu', 'Na', 'Bin', 'Đậu', 'Lạc', 'Gạo', 'Nếp', 'Ngô', 'Khoai', 'Sen', 'Cải'];
const GAMES = ['ten', 'pomelo', 'tuong', 'balloon', 'minnum', 'lantern', 'boat', 'hang', 'giua', 'trong', 'nho', 'chuot', 'hpb', 'khac', 'dem', 'xep', 'mau', 'tinh', 'lat', 'chen', 'keoco', 'dhang', 'nhotranh', 'ngoay', 'mecung', 'thaihanh'];
const LOOK = { role: ['chong', 'vo'], age: ['tre', 'trung', 'gia'], body: ['vua', 'beo', 'gay', 'cao'], fur: 16, robe: 16, skirt: 16, pants: 16, top: 16 };   // looks are only forwarded, the browser cleans them again

const NEWG = new Set(['chuot', 'hpb', 'khac', 'dem', 'xep', 'mau', 'tinh', 'lat', 'chen', 'dodan', 'keoco', 'dhang', 'nhotranh', 'ngoay', 'mecung', 'thaihanh']);   // dodan (folk-lore quiz) is not in the bag: it is dealt now and then, see startRound
const needCap = game => game === 'dodan' ? 3 : 2;   // the page version that knows the game
// an address as the ban list keys it: IPv6 only by its first four groups (one /64 network: a single machine owns the whole tail)
const ipKey = ip => { ip = String(ip || '').trim(); return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; };
// devices of cheaters (2026-10-23): refused at hello, the socket closed with 4003 (the same two as docs/supabase-bang-xep-hang-khoa.sql). Takes effect when the room object next restarts
const BANNED_DEVS = new Set(['llmtkvnjmpa1wfx0o0on', 't2fns94ywx89utpcdf4a']);
const TESTDEV = /^(testdev|boardreader|dbgdev|realp|realq|realz|realsolo|viewer|prodck|qqq|zzz)/;   // devices used by test.mjs: never written to the board
import { QUIZ, QUIZ_GROUPS } from './quiz.js';
const T = {
  MINP: 2, MAXP: 30, STAKE: 10,
  ANNOUNCE: 4000, RESULT: 9000, FIRST: 3000, WAIT: 2500,
  MAXMSG: 40,
  TEN_TARGET: 10000, TEN_SHOW: 3000, TEN_GRACE: 3200,
  POM_MIN: 2000, POM_SPAN: 1500, POM_GRACE: 700,
  TUONG_LEN: 18000, TUONG_D: 100, TUONG_V: 24, TUONG_GRACE: 250,
  BAL_LEN: 9000, BAL_MIN: 1800, BAL_SPAN: 3400,
  MIN_LEN: 12000,
  LAN_MIN: 2500, LAN_SPAN: 5000, LAN_WAIT: 2500, LAN_FS: 90,
  BOAT_LEN: 10000, BOAT_CPS: 14,
  KEOCO_PICK: 3000, KEOCO_LEN: 15000, KEOCO_CPS: 14,
  HANG_HOLES: 3, HANG_ROUNDS: 5, HANG_PICK: 4000, HANG_REVEAL: 1800,
  GIUA_LEN: 8000,
  TRONG_BEATS: 4, TRONG_N: 8, TRONG_GRACE: 2500,
  NHO_STEP: 700, NHO_WAIT: 11000,
  CHUOT_MIN: 2500, CHUOT_SPAN: 3500, CHUOT_LOCK: 1000, CHUOT_AFTER: 6000,
  HPB_LEN: 10000, KHAC_LEN: 15000, KHAC_N: 6, KHAC_LOCK: 2000,
  DEM_SHOW: 2200, DEM_LEN: 12000, XEP_LEN: 25000, XEP_PEN: 1000,
  MAU_LEN: 20000, MAU_N: 5, TINH_LEN: 15000, TINH_LOCK: 2000,
  DODAN_LEN: 22000, LAT_LEN: 25000, CHEN_SHOW: 1800, CHEN_SWAP: 450, CHEN_SWAPS: 8, CHEN_PICK: 6000,
};
// board periods (Vietnam time, UTC+7): d day, w week (Monday first), m month, a all time
const pkey = (per, t = Date.now()) => { const v = new Date(t + 7 * 36e5), day = Math.floor((t + 7 * 36e5) / 864e5); return per === 'd' ? day : per === 'w' ? Math.floor((day + 3) / 7) : v.getUTCFullYear() * 12 + v.getUTCMonth(); };
const PERS = ['d', 'w', 'm'];
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const pick = a => a[(Math.random() * a.length) | 0];

/* the 'tuong' race, simulated in steps of 20 ms from a player's hold / release events (the browser runs the same code, so
   everyone's runner can be drawn live from the events alone) */
function tuongSim(cfg, ev, end) {
  let pos = 0, hold = false, k = 0, ph = 0, caught = null, fin = null;
  for (let t = 0; t <= end; t += 20) {
    while (k < ev.length && ev[k][0] <= t) hold = ev[k++][1] === 'd';
    while (ph + 1 < cfg.ph.length && cfg.ph[ph + 1][0] <= t) ph++;
    if (hold && cfg.ph[ph][1] === 1 && t >= cfg.ph[ph][0] + cfg.grace) { caught = t; break; }
    if (hold) { pos += cfg.v * .02; if (pos >= cfg.D) { fin = t; pos = cfg.D; break; } }
  }
  return { pos, caught, fin };
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const o = req.headers.get('Origin') || 'null';
      if (!ORIGIN_OK.test(o)) return new Response('forbidden', { status: 403 });
      return env.ROOM.get(env.ROOM.idFromName('v20')).fetch(req);
    }
    if (u.pathname === '/online') {   // how many people are in the room now (shown on the chapter card)
      const o = req.headers.get('Origin') || '', h = { 'content-type': 'application/json', 'cache-control': 'no-store' };
      if (ORIGIN_OK.test(o)) h['access-control-allow-origin'] = o;
      const r = await env.ROOM.get(env.ROOM.idFromName('v20')).fetch(new Request(req.url.replace('/online', '/count')));
      return new Response(await r.text(), { headers: h });
    }
    if (u.pathname.startsWith('/jgr/')) {   // chương X: private jigsaw rooms (src/jigsawroom.js): /jgr/list /create /thumb /img /admin and the socket /jgr/ws?r=<room>
      const o = req.headers.get('Origin') || '', h = { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-headers': 'content-type, x-dev, x-pw', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
      if (ORIGIN_OK.test(o)) h['access-control-allow-origin'] = o;
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (ROOMS_OFF) return new Response('{"error":"off"}', { status: 410, headers: h });
      if (u.pathname === '/jgr/ws' && req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      if (u.pathname !== '/jgr/thumb' && u.pathname !== '/jgr/img' && !ORIGIN_OK.test(o)) return new Response('forbidden', { status: 403 });
      const reg = env.JIGSAW_REG.get(env.JIGSAW_REG.idFromName('main')), rid = u.searchParams.get('r') || '', room = () => /^[a-z0-9]{8}$/.test(rid) ? env.JIGSAW_ROOM.get(env.JIGSAW_ROOM.idFromName(rid)) : null;
      const reply = async r => { const hh = new Headers(r.headers); for (const [k, v] of Object.entries(h)) if (k.startsWith('access-control-allow-origin')) hh.set(k, v); return new Response(r.body, { status: r.status, headers: hh }); };
      if (u.pathname === '/jgr/ws') { const rm = room(); return rm ? rm.fetch(req) : new Response('no room', { status: 404 }); }
      if (u.pathname === '/jgr/list') return reply(await reg.fetch(new Request(u.origin + '/list?dev=' + encodeURIComponent(u.searchParams.get('dev') || ''))));
      if (u.pathname === '/jgr/thumb') return reply(await reg.fetch(new Request(u.origin + '/thumb?r=' + encodeURIComponent(rid))));
      if (u.pathname === '/jgr/create' && req.method === 'POST') { if (+(req.headers.get('content-length') || 0) > 3800000) return new Response('{"error":"big"}', { status: 413, headers: h }); return reply(await reg.fetch(new Request(u.origin + '/create', { method: 'POST', body: req.body }))); }
      if (u.pathname === '/jgr/img') { const rm = room(); return rm ? reply(await rm.fetch(new Request(u.origin + '/img', { headers: { 'x-dev': req.headers.get('x-dev') || '', 'x-pw': req.headers.get('x-pw') || '', 'CF-Connecting-IP': req.headers.get('CF-Connecting-IP') || '' } }))) : new Response('no room', { status: 404 }); }
      if (u.pathname === '/jgr/report' && req.method === 'POST') { const rm = room(); if (!rm) return new Response('no room', { status: 404 }); return reply(await rm.fetch(new Request(u.origin + '/report', { method: 'POST', body: req.body, headers: { 'CF-Connecting-IP': req.headers.get('CF-Connecting-IP') || '', 'x-test-ip': req.headers.get('x-test-ip') || '' } }))); }
      if (u.pathname === '/jgr/admin' && req.method === 'POST') { const rm = room(); if (!rm) return new Response('no room', { status: 404 }); if (+(req.headers.get('content-length') || 0) > 3800000) return new Response('{"error":"big"}', { status: 413, headers: h }); return reply(await rm.fetch(new Request(u.origin + '/admin', { method: 'POST', body: req.body }))); }
      return new Response('nope', { status: 404, headers: h });
    }
    if (u.pathname === '/jgr-admin/hidden' || u.pathname === '/jgr-admin/restore' || u.pathname === '/jgr-admin/delete' || u.pathname === '/jgr-admin/unlock' || u.pathname === '/jgr-admin/sweep') {   // the owner's tools for reported pictures: Bearer <ADMIN secret>. /hidden lists them; /restore?r=<id> or /delete?r=<id> settles one
      if (!env.ADMIN || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN) return new Response('forbidden', { status: 403 });
      if (u.pathname === '/jgr-admin/hidden') return env.JIGSAW_REG.get(env.JIGSAW_REG.idFromName('main')).fetch(new Request(u.origin + '/hidden'));
      if (u.pathname === '/jgr-admin/sweep') return env.JIGSAW_REG.get(env.JIGSAW_REG.idFromName('main')).fetch(new Request(u.origin + '/sweep' + u.search));   // ?age=<ms>: delete the rooms idle that long now (default: 3 days, 24 hours when nothing was joined)
      const rid = u.searchParams.get('r') || ''; if (!/^[a-z0-9]{8}$/.test(rid)) return new Response('r?', { status: 400 });
      return env.JIGSAW_ROOM.get(env.JIGSAW_ROOM.idFromName(rid)).fetch(new Request(u.origin + '/sudo', { method: 'POST', body: JSON.stringify({ act: u.pathname.split('/').pop() }) }));
    }
    if (u.pathname === '/jg') {   // chương X: one shared jigsaw a picture (?p=vq: Vinh quy bai to, played; anything else: the first print, finished, answered by the Worker itself)
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const o = req.headers.get('Origin') || 'null';
      if (!ORIGIN_OK.test(o)) return new Response('forbidden', { status: 403 });
      if (u.searchParams.get('p') === 'vq') return env.JIGSAW_VQ.get(env.JIGSAW_VQ.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'dg') return env.JIGSAW_DG2.get(env.JIGSAW_DG2.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'lh') return env.JIGSAW_LH.get(env.JIGSAW_LH.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'ly') return env.JIGSAW_LY.get(env.JIGSAW_LY.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'lo') return env.JIGSAW_LO.get(env.JIGSAW_LO.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'nh') return env.JIGSAW_NH.get(env.JIGSAW_NH.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'hb') return env.JIGSAW_HB.get(env.JIGSAW_HB.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'tb') return env.JIGSAW_TB.get(env.JIGSAW_TB.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'td') return env.JIGSAW_TD.get(env.JIGSAW_TD.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'cc') return env.JIGSAW_CC.get(env.JIGSAW_CC.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'ot') return env.JIGSAW_OT.get(env.JIGSAW_OT.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'nc') return env.JIGSAW_NC.get(env.JIGSAW_NC.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'bm') return env.JIGSAW_BM.get(env.JIGSAW_BM.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'tc') return env.JIGSAW_TC.get(env.JIGSAW_TC.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'xc') return env.JIGSAW_XC.get(env.JIGSAW_XC.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'tg') return env.JIGSAW_TG.get(env.JIGSAW_TG.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'lv') return env.JIGSAW_LV.get(env.JIGSAW_LV.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'mu') return env.JIGSAW_MU.get(env.JIGSAW_MU.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'bn') return env.JIGSAW_BN.get(env.JIGSAW_BN.idFromName('main')).fetch(req);
      if (u.searchParams.get('p') === 'mt') return env.JIGSAW_MT.get(env.JIGSAW_MT.idFromName('main')).fetch(req);
      return frozenJg();
    }
    if (u.pathname === '/jg-online' || u.pathname === '/jg-list') {   // /jg-online?p=vq: that picture's numbers; /jg-list: every picture's, in one request
      const o = req.headers.get('Origin') || '', h = { 'content-type': 'application/json', 'cache-control': 'no-store' };
      if (ORIGIN_OK.test(o)) h['access-control-allow-origin'] = o;
      const vq = async () => (await env.JIGSAW_VQ.get(env.JIGSAW_VQ.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const dg = async () => (await env.JIGSAW_DG2.get(env.JIGSAW_DG2.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const lh = async () => (await env.JIGSAW_LH.get(env.JIGSAW_LH.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const ly = async () => (await env.JIGSAW_LY.get(env.JIGSAW_LY.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const lo = async () => (await env.JIGSAW_LO.get(env.JIGSAW_LO.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const nh = async () => (await env.JIGSAW_NH.get(env.JIGSAW_NH.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const hb = async () => (await env.JIGSAW_HB.get(env.JIGSAW_HB.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const tb = async () => (await env.JIGSAW_TB.get(env.JIGSAW_TB.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const td = async () => (await env.JIGSAW_TD.get(env.JIGSAW_TD.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const cc = async () => (await env.JIGSAW_CC.get(env.JIGSAW_CC.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const ot = async () => (await env.JIGSAW_OT.get(env.JIGSAW_OT.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const nc = async () => (await env.JIGSAW_NC.get(env.JIGSAW_NC.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const bm = async () => (await env.JIGSAW_BM.get(env.JIGSAW_BM.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const tc = async () => (await env.JIGSAW_TC.get(env.JIGSAW_TC.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const xc = async () => (await env.JIGSAW_XC.get(env.JIGSAW_XC.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const tg = async () => (await env.JIGSAW_TG.get(env.JIGSAW_TG.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const lv = async () => (await env.JIGSAW_LV.get(env.JIGSAW_LV.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const mu = async () => (await env.JIGSAW_MU.get(env.JIGSAW_MU.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const bn = async () => (await env.JIGSAW_BN.get(env.JIGSAW_BN.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      const mt = async () => (await env.JIGSAW_MT.get(env.JIGSAW_MT.idFromName('main')).fetch(new Request(u.origin + '/count'))).text();
      if (u.pathname === '/jg-list') return new Response(await memo('jgl', 30000, async () => '{"puzzles":{"dcm":' + FROZEN_COUNT + ',"vq":' + await vq() + ',"dg":' + await dg() + ',"lh":' + await lh() + ',"ly":' + await ly() + ',"lo":' + await lo() + ',"nh":' + await nh() + ',"hb":' + await hb() + ',"tb":' + await tb() + ',"td":' + await td() + ',"cc":' + await cc() + ',"ot":' + await ot() + ',"nc":' + await nc() + ',"bm":' + await bm() + ',"tc":' + await tc() + ',"xc":' + await xc() + ',"tg":' + await tg() + ',"lv":' + await lv() + ',"mu":' + await mu() + ',"bn":' + await bn() + ',"mt":' + await mt() + '}}'), { headers: h });
      const pp = u.searchParams.get('p');
      return new Response(await memo('jgo' + pp, 30000, async () => pp === 'vq' ? await vq() : pp === 'dg' ? await dg() : pp === 'lh' ? await lh() : pp === 'ly' ? await ly() : pp === 'lo' ? await lo() : pp === 'nh' ? await nh() : pp === 'hb' ? await hb() : pp === 'tb' ? await tb() : pp === 'td' ? await td() : pp === 'cc' ? await cc() : pp === 'ot' ? await ot() : pp === 'nc' ? await nc() : pp === 'bm' ? await bm() : pp === 'tc' ? await tc() : pp === 'xc' ? await xc() : pp === 'tg' ? await tg() : pp === 'lv' ? await lv() : pp === 'mu' ? await mu() : pp === 'bn' ? await bn() : pp === 'mt' ? await mt() : FROZEN_COUNT), { headers: h });
    }
    if (u.pathname === '/jg-sus' || u.pathname === '/jg-ban' || u.pathname === '/jg-log' || u.pathname === '/jg-reset' || u.pathname === '/jg-who' || u.pathname === '/jg-purge' || u.pathname === '/jg-revert' || u.pathname === '/jg-reports') {   // the owner's tools: who is busy, bans, the join log, a reset; ?p=dg for Đàn gà, else Vinh quy: Bearer <ADMIN secret>
      if (!env.ADMIN || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN) return new Response('forbidden', { status: 403 });
      const pq = u.searchParams.get('p'), ns = pq === 'dg' ? env.JIGSAW_DG2 : pq === 'lh' ? env.JIGSAW_LH : pq === 'ly' ? env.JIGSAW_LY : pq === 'lo' ? env.JIGSAW_LO : pq === 'nh' ? env.JIGSAW_NH : pq === 'hb' ? env.JIGSAW_HB : pq === 'tb' ? env.JIGSAW_TB : pq === 'td' ? env.JIGSAW_TD : pq === 'cc' ? env.JIGSAW_CC : pq === 'ot' ? env.JIGSAW_OT : pq === 'nc' ? env.JIGSAW_NC : pq === 'bm' ? env.JIGSAW_BM : pq === 'tc' ? env.JIGSAW_TC : pq === 'xc' ? env.JIGSAW_XC : pq === 'tg' ? env.JIGSAW_TG : pq === 'lv' ? env.JIGSAW_LV : pq === 'mu' ? env.JIGSAW_MU : pq === 'bn' ? env.JIGSAW_BN : pq === 'mt' ? env.JIGSAW_MT : env.JIGSAW_VQ, path = u.pathname.replace('/jg-', '/');
      return ns.get(ns.idFromName('main')).fetch(new Request(u.origin + path + u.search));
    }
    if (u.pathname === '/hl-sus' || u.pathname === '/hl-ban' || u.pathname === '/hl-who') {   // the owner's tools for Hội Làng: who is in the room (with address), ban / free an address or a device, find a device by name: Bearer <ADMIN secret>
      if (!env.ADMIN || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN) return new Response('forbidden', { status: 403 });
      return env.ROOM.get(env.ROOM.idFromName('v20')).fetch(new Request(u.origin + u.pathname.replace('/hl-', '/') + u.search));
    }
    if (u.pathname === '/stats') {   // the owner's daily numbers: Authorization: Bearer <ADMIN secret>
      if (!env.ADMIN || req.headers.get('Authorization') !== 'Bearer ' + env.ADMIN) return new Response('forbidden', { status: 403 });
      return env.ROOM.get(env.ROOM.idFromName('v20')).fetch(new Request(req.url.replace('/stats', '/days')));
    }
    return new Response('Đám Cưới Chuột · phòng chơi chung', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};

// the players' numbers, the board and the day records: kept here under one fixed name (the room itself may be renamed on a deploy)
export class Store extends DurableObject {
  get(k) { return this.ctx.storage.get(k); }
  put(a, b) { return b === undefined ? this.ctx.storage.put(a) : this.ctx.storage.put(a, b); }
  async list(o) { return [...(await this.ctx.storage.list(o))]; }
  delete(k) { return this.ctx.storage.delete(k); }
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.kv = env.STORE.get(env.STORE.idFromName('main'));
    this.conns = new Map(); this.round = null; this.n = 0; this.recent = []; this.timer = null; this.nextId = 1;
    this.stats = new Map();    // dev → { n, r, w, won, lost, g: { game: [rounds, wins] } }, loaded when a player says hello, saved after every result
    this.top = null; this.topAt = 0; this.dirty = new Set();
  }

  // bans: { key: until } where key is a device id or an address (ipKey); kept in the store, loaded once. An address ban is short on purpose (many players share one).
  async loadBans() {
    if (this.bans) return;
    this.bans = new Map(); let o = null; try { o = await this.kv.get('bans'); } catch (e) {}
    if (o) for (const [k, t] of Object.entries(o)) if (t > Date.now()) this.bans.set(k, t);
  }
  banned(key) { const t = key && this.bans && this.bans.get(key); if (!t) return false; if (t < Date.now()) { this.bans.delete(key); return false; } return true; }
  saveBans() { const o = {}, now = Date.now(); for (const [k, t] of this.bans) if (t > now) o[k] = t; this.kv.put('bans', o).catch(() => {}); }
  ban(key, ms) { if (!key) return; this.bans.set(key, Date.now() + ms); for (const c of [...this.conns.values()]) if (c.dev === key || c.ipk === key) { try { c.ws.close(4003, 'busy'); } catch (e) {} } this.saveBans(); }
  async admin(u) {
    await this.loadBans();
    const json = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    if (u.pathname === '/sus') {
      const now = Date.now();
      return json({ live: this.humans().map(c => ({ id: c.id, name: c.name, dev: c.dev, ip: c.ip, secs: Math.round((now - c.at) / 1000) })), bans: [...this.bans].filter(([, t]) => t > now).map(([k, t]) => [k, Math.round((t - now) / 60000) + ' min']) });
    }
    if (u.pathname === '/ban') {   // /ban?dev=…|ip=…[&mins=N][&un=1]
      const dev = u.searchParams.get('dev'), ip = u.searchParams.get('ip'), key = dev || (ip ? ipKey(ip) : ''); if (!key) return json({ error: 'dev or ip' });
      if (u.searchParams.get('un')) { this.bans.delete(key); this.saveBans(); return json({ ok: 'freed', key }); }
      const mins = +u.searchParams.get('mins') || (dev ? 60 * 24 * 365 : 30); this.ban(key, mins * 60000); return json({ ok: 'banned', key, mins });
    }
    if (u.pathname === '/who') {
      const q = (u.searchParams.get('name') || '').toLowerCase(); if (!q) return json({ error: 'name' });
      const all = await this.kv.list({ prefix: 'u:', limit: 5000 }), out = [];
      for (const [k, v] of all) { const s = this.stats.get(k.slice(2)) || v; if (s && String(s.n || '').toLowerCase().includes(q)) out.push({ dev: k.slice(2), n: s.n, rounds: s.r }); }
      for (const [dev, st] of this.stats) if (!out.some(o => o.dev === dev) && String(st.n || '').toLowerCase().includes(q)) out.push({ dev, n: st.n, rounds: st.r });   // players of the last minute are not in the store yet
      return json({ found: out });
    }
    return json({ error: 'unknown' });
  }

  async fetch(req) {
    const pth = req && new URL(req.url).pathname;
    if (pth === '/sus' || pth === '/ban' || pth === '/who') return this.admin(new URL(req.url));
    if (req && new URL(req.url).pathname === '/count') return new Response(JSON.stringify({ n: this.humans().filter(c => !TESTDEV.test(c.dev)).length }));
    if (req && new URL(req.url).pathname === '/days') {
      const all = await this.kv.list({ prefix: 'd:', reverse: true, limit: 90 }), out = [];
      for (const [k, v] of all) out.push({ day: k.slice(2), players: v.players, peak: v.peak, peakAt: v.peakAt, rounds: v.rounds, maxSeat: v.maxSeat });
      return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json' } });
    }
    await this.loadBans();
    const ip = (req && req.headers.get('CF-Connecting-IP')) || '', ipk = ipKey(ip);
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    server.accept();
    if (this.banned(ipk)) { server.close(4003, 'busy'); return new Response(null, { status: 101, webSocket: client }); }   // accepted and closed with a code, so the page can say why
    const c = { ws: server, id: 'p' + (this.nextId++), dev: '', name: '', look: null, joined: false, ok: false, idle: true, miss: 0, rtt: 150, seen: Date.now(), win: 0, cnt: 0, ip, ipk, at: Date.now() };
    this.conns.set(c.id, c);
    server.addEventListener('message', e => this.onMsg(c, e.data));
    server.addEventListener('close', () => this.onClose(c));
    server.addEventListener('error', () => this.onClose(c));
    return new Response(null, { status: 101, webSocket: client });
  }

  send(c, o) { try { c.ws.send(JSON.stringify(o)); } catch (e) {} }
  all(o) { const s = JSON.stringify(o); for (const c of this.conns.values()) if (c.joined) { try { c.ws.send(s); } catch (e) {} } }
  humans() { return [...this.conns.values()].filter(c => c.joined); }

  async onMsg(c, raw) {
    const now = Date.now();
    if (now - c.win > 1000) { c.win = now; c.cnt = 0; } if (++c.cnt > T.MAXMSG) return;
    c.seen = now;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'hello' && !c.joined) {
      let name = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);
      if (!name || BAD.test(name)) name = 'Chuột ' + c.id.slice(1);
      c.name = name; c.dev = /^[a-z0-9]{12,40}$/.test(m.dev || '') ? m.dev : 'x' + c.id + Math.random().toString(36).slice(2, 10); c.look = this.cleanLook(m.look); c.ok = !!m.ok; c.cap = +m.cap || 1;   // cap 2 = knows the newer games
      if (BANNED_DEVS.has(c.dev) || this.banned(c.dev)) { try { c.ws.close(4003, 'busy'); } catch (e) {} return; }
      const st = await this.getStats(c.dev); st.n = name;
      c.joined = true; this.noteJoin(c);
      this.send(c, { t: 'welcome', id: c.id, now: Date.now(), stake: T.STAKE, round: (this.round && NEWG.has(this.round.game) && !(c.cap >= needCap(this.round.game))) ? null : this.pubRound(), players: this.playerList(), stat: this.pubStat(st) });
      this.all({ t: 'players', players: this.playerList() });
      this.wake();
    } else if (m.t === 'sync') this.send(c, { t: 'sync', c: m.c, s: Date.now() });
    else if (m.t === 'pong') { const r = Date.now() - (+m.s || 0); if (r >= 0 && r < 5000) c.rtt = c.rtt * .6 + r * .4; }
    else if (!c.joined) return;
    else if (m.t === 'bal') { const ok = !!m.ok; if (ok !== c.ok) { c.ok = ok; this.all({ t: 'players', players: this.playerList() }); } }
    else if (m.t === 'chat') {
      const now2 = Date.now(); if (now2 - (c.chatAt || 0) < CHAT_GAP) return; const text = cleanChat(m.s); if (!text) return; c.chatAt = now2;
      this.all({ t: 'chat', id: c.id, s: text });
    }
    else if (m.t === 'emote') {   // a little face over the player's mouse (six kinds), one every 2 s
      const now3 = Date.now(), k = m.k | 0; if (now3 - (c.emoAt || 0) < 2000 || k < 0 || k > 5) return; c.emoAt = now3;
      this.all({ t: 'emote', id: c.id, k });
    }
    else if (m.t === 'rest') { if (!c.idle) { c.idle = true; this.all({ t: 'players', players: this.playerList() }); } }   // "Tạm nghỉ": only watch
    else if (m.t === 'join') { if (c.idle) { c.idle = false; c.miss = 0; this.all({ t: 'players', players: this.playerList() }); } }
    else if (m.t === 'act') this.onAct(c, m);
    else if (m.t === 'board') this.sendBoard(c, m.per);
  }
  cleanLook(l) {
    if (!l || typeof l !== 'object') return null;
    const o = {}; for (const k of Object.keys(LOOK)) { const v = String(l[k] ?? '').slice(0, 16); if (v) o[k] = v; } return o;
  }
  onClose(c) {
    if (!this.conns.delete(c.id)) return;
    if (c.joined) this.all({ t: 'players', players: this.playerList() });
    if (!this.humans().length) this.stop();
  }
  playerList() {
    const r = this.round, seated = r ? r.seated : null;
    return [...this.humans().map(c => ({ id: c.id, name: c.name, look: c.look, bot: false, seat: !!(seated && seated.has(c.id)), ok: c.ok, idle: c.idle })),
      ...(r ? [...r.bots.values()].map(b => ({ id: b.id, name: b.name, sort: b.sort, bot: true, seat: true, ok: true, idle: false })) : [])];
  }
  pubRound() {
    const r = this.round; if (!r || r.state === 'wait') return null;
    return { solo: !!r.solo, n: r.n, game: r.game, announce: r.announce, t0: r.t0, state: r.state, seated: [...r.seated.keys()], cfg: r.cfg, live: r.live, holes: r.holes, go: !!r.sent, result: r.state === 'result' ? r.result : undefined };
  }

  /* ---- the day's numbers for the owner: different players, most online at once, rounds, the fullest round (Vietnam date) ---- */
  async dayDoc() {
    const k = 'd:' + new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
    if (!this.day || this.day.k !== k) this.day = { k, v: (await this.kv.get(k)) || { players: 0, peak: 0, peakAt: 0, rounds: 0, maxSeat: 0, devs: {} } };
    return this.day;
  }
  async noteDay(fn) {
    const d = await this.dayDoc(); if (fn(d.v) !== false) this.later({ [d.k]: d.v });
  }
  // stats and the day's numbers are written at most once a minute (and when the room empties): see the note above Room's save rows
  later(keys) {
    this.pend = Object.assign(this.pend || {}, keys);
    if (!this.pendT) this.pendT = setTimeout(() => { this.pendT = null; this.flushPend(); }, 60000);
  }
  async flushPend() {
    const k = this.pend; this.pend = null; if (!k || !Object.keys(k).length) return;
    try { await this.kv.put(k); } catch (e) { this.pend = Object.assign(k, this.pend || {}); }
  }
  noteJoin(c) {
    if (TESTDEV.test(c.dev)) return;
    const online = this.humans().filter(x => !TESTDEV.test(x.dev)).length;
    this.noteDay(v => {
      let ch = false;
      if (!v.devs[c.dev.slice(0, 12)]) { v.devs[c.dev.slice(0, 12)] = 1; v.players = Object.keys(v.devs).length; ch = true; }
      if (online > v.peak) { v.peak = online; v.peakAt = Date.now(); ch = true; }
      return ch;
    });
  }
  noteRound(r) {
    if (r.solo) return;
    const n = [...r.seated.values()].filter(c => !TESTDEV.test(c.dev)).length; if (!n) return;
    this.noteDay(v => { v.rounds++; if (n > v.maxSeat) v.maxSeat = n; });
  }

  /* ---- stats and the board ---- */
  async getStats(dev) {
    let s = this.stats.get(dev);
    if (!s) { s = (await this.kv.get('u:' + dev)) || { n: '', r: 0, w: 0, won: 0, lost: 0, g: {} }; this.stats.set(dev, s); }
    return s;
  }
  pubStat(s) { return { r: s.r, w: s.w, won: s.won, lost: s.lost, g: s.g }; }
  async sendBoard(c, per) {
    per = per === 'd' || per === 'w' || per === 'm' ? per : 'a';
    const now = Date.now(); this.tops = this.tops || {};
    let cur = this.tops[per];
    if (!cur || now - cur.at > 30000) {
      const all = await this.kv.list({ prefix: 'u:', limit: 3000 }), rows = [];
      const junk = []; for (const [k, v] of all) { if (TESTDEV.test(k.slice(2))) { junk.push(k); continue; } const x = per === 'a' ? v : (v.p && v.p[per] && v.p[per].k === pkey(per) ? v.p[per] : null); if (x && x.r > 0) rows.push({ dev: k.slice(2), n: v.n, r: x.r, w: x.w, won: x.won, lost: x.lost, net: x.won - x.lost }); }
      if (junk.length) try { await this.kv.delete(junk); } catch (e) {}   // the test clients (test.mjs) are not players
      rows.sort((a, b) => b.net - a.net || b.w - a.w || a.dev.localeCompare(b.dev));
      cur = this.tops[per] = { rows, at: now };
    }
    const top = cur.rows, me = top.findIndex(x => x.dev === c.dev);
    this.send(c, { t: 'board', per, total: top.length, top: top.slice(0, 100).map(x => ({ n: x.n, r: x.r, w: x.w, won: x.won, lost: x.lost, net: x.net, me: x.dev === c.dev })), me: me >= 0 ? { pos: me + 1, ...top[me], dev: undefined } : null });
  }

  /* ---- the schedule ---- */
  wake() { if (!this.timer) { this.timer = setInterval(() => this.tick(), 100); if (!this.round) this.startRound(Date.now() + T.FIRST); } }
  stop() { clearInterval(this.timer); this.timer = null; this.round = null; clearTimeout(this.pendT); this.pendT = null; this.flushPend(); }
  eligible() { return this.humans().filter(c => c.ok && !c.idle); }
  tick() {
    const now = Date.now();
    for (const c of [...this.conns.values()]) if (now - c.seen > 20000) { try { c.ws.close(1001, 'idle'); } catch (e) {} this.onClose(c); }
    if (!this.timer) return;
    if (now - (this.pingAt || 0) > 4000) { this.pingAt = now; for (const c of this.conns.values()) this.send(c, { t: 'ping', s: now }); }
    const r = this.round; if (!r) return;
    if (r.state === 'wait') { if (now >= r.next) this.startRound(now + 200); return; }
    if (r.state === 'announce' && now >= r.t0) r.state = 'run';
    if (r.state === 'run') {
      for (const a of r.plan) if (!a.done && now >= r.t0 + a.p) { a.done = true; this.act(r, a.id, a.a, a.p, now, true); }
      this.gameTick(r, now);
      if (r.state === 'run' && (now >= r.deadline || this.allDone(r))) this.finish(r);
    } else if (r.state === 'result' && now >= r.next) this.startRound(now + 200);
  }
  startRound(at) {
    const hs0 = this.eligible(); if (!this.humans().length) { this.stop(); return; }
    // one person alone: a practice round, no stake, nothing on the board
    const lone = this.humans().filter(c => !c.idle), solo = hs0.length < T.MINP && lone.length >= 1, hs = solo ? lone : hs0;
    if (!solo && hs.length < T.MINP) { this.round = { state: 'wait', next: Date.now() + T.WAIT, n: this.n, seated: new Map(), bots: new Map(), plan: [] }; this.all({ t: 'round', n: this.n, wait: true }); this.all({ t: 'players', players: this.playerList() }); return; }
    // a shuffled bag: every game once in random order, then a new shuffle (the first of a new bag is never the last played)
    if (!this.bag || !this.bag.length) { const b = [...GAMES]; for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } if (b[0] === this.lastGame) b.push(b.shift()); this.bag = b; }
    let game = (this.env && GAMES.includes(this.env.ONLY_GAME)) ? this.env.ONLY_GAME : this.bag.shift();   // ONLY_GAME: a local test switch (wrangler dev --var), not set in production
    this.sinceQuiz = (this.sinceQuiz || 0) + 1;   // the quiz now and then (about one round in fourteen, never twice within eight rounds)
    if (!(this.env && this.env.ONLY_GAME) && this.sinceQuiz >= 8 && Math.random() < .12 && hs.some(c => c.cap >= 3)) { this.bag.unshift(game); game = 'dodan'; this.sinceQuiz = 0; }
    if (this.env && this.env.ONLY_GAME === 'dodan') game = 'dodan';
    const newOk = c => c.cap >= needCap(game);   // a page that says cap 2 / 3 knows the newer games
    if (NEWG.has(game) && !hs.some(newOk)) { const bi = this.bag.findIndex(x => !NEWG.has(x)); game = bi >= 0 ? this.bag.splice(bi, 1)[0] : pick(GAMES.filter(x => !NEWG.has(x))); }
    this.lastGame = game;
    const pool = NEWG.has(game) ? hs.filter(newOk) : hs, solo2 = solo || pool.length < T.MINP;
    // more people than seats: those who sat out the most recent rounds go first
    const order = pool.map((c, i) => [c, i]).sort((a, b) => ((a[0].last || 0) - (b[0].last || 0)) || a[1] - b[1]).map(x => x[0]);
    const seated = new Map(); for (const c of order.slice(0, T.MAXP)) { seated.set(c.id, c); c.last = this.n + 1; }
    const bots = new Map();   // no bots any more: a lone player just practises { const id = 'b' + (k + 1); bots.set(id, { id, name: BOT_NAMES[(this.n * 3 + k * 7) % BOT_NAMES.length], sort: (this.n + k * 7) % 27, skill: rnd(0, 1) }); }
    const r = { solo: solo2, n: ++this.n, game, announce: at, t0: at + T.ANNOUNCE, state: 'announce', seated, bots, cfg: {}, live: [], plan: [], inp: new Map(), ev: new Map(), sub: 0 };
    this.setup(r);
    this.round = r;
    for (const c of seated.values()) c.inRound = false;
    this.all({ t: 'players', players: this.playerList() });
    const full = { t: 'round', ...this.pubRound(), bots: [...bots.values()].map(b => ({ id: b.id, name: b.name, sort: b.sort })) };
    for (const c of this.conns.values()) this.send(c, NEWG.has(game) && !newOk(c) ? { t: 'round', n: r.n, wait: true } : full);   // an old page is told to wait out a game it cannot draw
  }
  ids(r) { return [...r.seated.keys(), ...r.bots.keys()]; }
  push(r, id, p, a) { r.plan.push({ id, p: Math.max(1, Math.round(p)), a, done: false }); }

  /* ---- per game: set up (including what the bots will do) ---- */
  setup(r) {
    const g = r.game, ids = this.ids(r), t0 = r.t0, cfg = r.cfg, bots = [...r.bots.values()];
    if (NEWG.has(g)) return this.setupNew(r, g, ids, t0, cfg);
    if (g === 'ten') {
      cfg.target = T.TEN_TARGET; cfg.show = T.TEN_SHOW; r.deadline = t0 + cfg.target + T.TEN_GRACE;
      for (const b of bots) this.push(r, b.id, cfg.target + gauss() * (70 + b.skill * 230), { k: 'p' });
    } else if (g === 'trong') {
      const b0 = ri(520, 760); cfg.b = b0; cfg.beats = T.TRONG_BEATS; cfg.target = b0 * T.TRONG_N; r.deadline = t0 + cfg.target + T.TRONG_GRACE;
      for (const b of bots) this.push(r, b.id, cfg.target + gauss() * (30 + b.skill * 160), { k: 'p' });
    } else if (g === 'pomelo') {
      cfg.tf = {}; for (const id of ids) cfg.tf[id] = ri(T.POM_MIN, T.POM_MIN + T.POM_SPAN);
      r.deadline = t0 + Math.max(...Object.values(cfg.tf)) + T.POM_GRACE;
      for (const b of bots) { const tf = cfg.tf[b.id], risky = Math.random() < .12, aim = rnd(.02, .3); this.push(r, b.id, risky ? tf + 50 : tf * Math.sqrt(1 - aim), { k: 'p' }); }
    } else if (g === 'giua') {
      cfg.T = {}; cfg.phi = {}; for (const id of ids) { cfg.T[id] = ri(1100, 1900); cfg.phi[id] = +Math.random().toFixed(3); }
      r.deadline = t0 + T.GIUA_LEN;
      for (const b of bots) {   // the first time after a random moment that the slider is near the middle, to the bot's skill
        const want = .5 + (Math.random() < .5 ? -1 : 1) * Math.abs(gauss()) * (.015 + (1 - b.skill) * .1); let p = rnd(1500, 5500);
        for (let k = 0; k < 600; k++, p += 10) if (Math.abs(this.giuaX(cfg, b.id, p) - want) < .012) break;
        this.push(r, b.id, p, { k: 'p' });
      }
    } else if (g === 'tuong') {
      const ph = []; let t = 0, dir = 0; while (t < T.TUONG_LEN) { ph.push([Math.round(t), dir]); t += dir === 0 ? rnd(2200, 3600) : rnd(1000, 1900); dir ^= 1; }
      cfg.ph = ph; cfg.D = T.TUONG_D; cfg.v = T.TUONG_V; cfg.grace = T.TUONG_GRACE; cfg.len = T.TUONG_LEN; r.deadline = t0 + T.TUONG_LEN + 300;
      for (const b of bots) {
        const slow = .4 + b.skill * .6;   // a skilled bot reacts quickly and stops just before the cat turns
        for (let i = 0; i < ph.length; i += 2) {
          const start = ph[i][0], face = ph[i + 1] ? ph[i + 1][0] : T.TUONG_LEN;
          const down = start + rnd(220, 520) * (2 - slow), mistake = Math.random() < .1 + (1 - b.skill) * .1;
          const up = mistake ? face + rnd(300, 700) : face - rnd(40, 260) * (2 - slow);
          if (up > down + 120) { this.push(r, b.id, down, { k: 'd' }); this.push(r, b.id, up, { k: 'u' }); }
        }
      }
    } else if (g === 'balloon') {
      cfg.len = T.BAL_LEN; r.deadline = t0 + T.BAL_LEN; r.thr = {}; const th = ri(T.BAL_MIN, T.BAL_MIN + T.BAL_SPAN); for (const id of ids) r.thr[id] = th;   // one mark for the whole room
      for (const b of bots) { const d = rnd(300, 1800), hold = r.thr[b.id] * (.45 + b.skill * .6 + gauss() * .08); this.push(r, b.id, d, { k: 'd' }); this.push(r, b.id, d + hold, { k: 'u' }); }
    } else if (g === 'minnum') {
      cfg.max = Math.max(5, Math.min(15, Math.ceil(ids.length / 2) + 1)); r.deadline = t0 + T.MIN_LEN; cfg.len = T.MIN_LEN;
      for (const b of bots) { let w = [], s = 0; for (let v = 1; v <= cfg.max; v++) { const x = 1 / v ** 1.1 + Math.random() * .1; w.push(x); s += x; } let q = Math.random() * s, v = 1; while (v < cfg.max && (q -= w[v - 1]) > 0) v++; this.push(r, b.id, rnd(2000, 9500), { k: 'v', v }); }
    } else if (g === 'lantern') {
      r.s = t0 + T.LAN_MIN + Math.random() * T.LAN_SPAN; cfg.min = T.LAN_MIN; cfg.max = T.LAN_MIN + T.LAN_SPAN; r.deadline = r.s + T.LAN_WAIT; r.sent = false;
      for (const b of bots) { const early = Math.random() < .08; this.push(r, b.id, (r.s - t0) + (early ? -rnd(50, 800) : Math.max(150, 270 + gauss() * (50 + (1 - b.skill) * 60) - b.skill * 40)), { k: 'p', bot: true }); }
    } else if (g === 'boat') {
      cfg.len = T.BOAT_LEN; r.deadline = t0 + T.BOAT_LEN + 450; r.tap = new Map(); r.progAt = 0;
      for (const b of bots) { const cps = 5.2 + b.skill * 3.6; for (let k = 1; k <= 20; k++) this.push(r, b.id, k * 500 + rnd(-40, 40), { k: 't', c: Math.max(0, Math.round(cps * .5 + gauss())) }); }
    } else if (g === 'hang') {
      cfg.holes = T.HANG_HOLES; cfg.rounds = T.HANG_ROUNDS; cfg.pick = T.HANG_PICK; cfg.slot = T.HANG_PICK + T.HANG_REVEAL; r.deadline = t0 + cfg.rounds * cfg.slot + 200;
      r.alive = new Set(ids); r.sub = 0; r.picks = new Map(); r.survived = new Map(ids.map(id => [id, 0])); r.holes = [];
      for (const b of bots) for (let i = 0; i < cfg.rounds; i++) this.push(r, b.id, i * cfg.slot + rnd(900, 3400), { k: 'h', v: ri(0, cfg.holes - 1), i });
    } else if (g === 'nho') {
      const len = ri(6, 8); cfg.seq = Array.from({ length: len }, () => ri(0, 3)); cfg.step = T.NHO_STEP; cfg.showEnd = len * T.NHO_STEP + 500; r.deadline = t0 + cfg.showEnd + T.NHO_WAIT;
      r.prog = new Map(ids.map(id => [id, { c: 0, bad: false, at: 0 }]));
      for (const b of bots) { const good = .84 + b.skill * .15; let p = cfg.showEnd + rnd(500, 1500); for (let i = 0; i < len; i++) { p += rnd(380, 900); const ok = Math.random() < good; this.push(r, b.id, p, { k: 'm', v: ok ? cfg.seq[i] : (cfg.seq[i] + 1 + ri(0, 2)) % 4 }); if (!ok) break; } }
    }
  }
  setupNew(r, g, ids, t0, cfg) {
    if (g === 'chuot') {
      r.s = t0 + T.CHUOT_MIN + Math.random() * T.CHUOT_SPAN; cfg.hole = ri(0, 8); cfg.min = T.CHUOT_MIN; cfg.max = T.CHUOT_MIN + T.CHUOT_SPAN; r.deadline = r.s + T.CHUOT_AFTER; r.sent = false;
    } else if (g === 'hpb') {
      cfg.len = T.HPB_LEN; r.deadline = t0 + T.HPB_LEN;
    } else if (g === 'khac') {
      cfg.n = T.KHAC_N; cfg.odd = ri(0, T.KHAC_N * T.KHAC_N - 1); cfg.hue = ri(0, 359); cfg.dl = 6; cfg.lock = T.KHAC_LOCK; r.deadline = t0 + T.KHAC_LEN;
    } else if (g === 'dem') {   // count the mice: 5 turns, running total, closest to the true total wins
      const defs = [
        { n: [2, 3], show: 1000, kind: 'static' },    // a couple of mice, 1 second
        { n: [3, 6], show: 2000, kind: 'scatter' },   // more, scattered around
        { n: [3, 8], show: 2000, kind: 'white' },     // from turn 3 on: 3-8 mice, 2-3 of them white
        { n: [3, 8], show: 2500, kind: 'chaos' },     // running around chaotically
        { n: [3, 8], show: 3000, kind: 'run' },       // the whole herd runs across the screen
      ];
      const INPUT = 3000;   // 3s to type the count after the mice hide
      let prevN = -1;
      const turns = defs.map((d, di) => {
        let n = ri(d.n[0], d.n[1]); for (let k = 0; k < 8 && n === prevN; k++) n = ri(d.n[0], d.n[1]);   // never the same count twice in a row
        prevN = n; const mice = [];
        // place mice with minimum separation so none touch/overlap
        // mouse is ~0.24 wide x 0.15 tall; use generous margins: dx>0.30 or dy>0.20
        // run turn: fixed y lanes (like race tracks) so they never overlap while running
        const isRun = d.kind === 'run', wCnt = di >= 2 ? Math.min(ri(2, 3), n - 1) : 0, wset = new Set();
        while (wset.size < wCnt) wset.add(ri(0, n - 1));   // 2-3 white mice from turn 3 on, anywhere in the herd
        const laneH = isRun ? 0.76 / n : 0;
        for (let i = 0; i < n; i++) {
          let x = 0.5, y = 0.5;
          if (isRun) {
            y = 0.12 + (i + 0.5) * laneH + (Math.random() - 0.5) * laneH * 0.25;
            x = 0.5;
          } else {
            for (let tr = 0; tr < 300; tr++) {
              x = 0.08 + Math.random() * 0.84; y = 0.12 + Math.random() * 0.76;
              if (mice.every(m => Math.abs(m.x - x) > 0.30 || Math.abs(m.y - y) > 0.20)) break;
              if (tr === 299) { x = 0.10 + (i % 3) * 0.32; y = 0.20 + Math.floor(i / 3) * 0.30; }   // grid fallback
            }
          }
          mice.push({
            x: +x.toFixed(3), y: +y.toFixed(3),
            w: wset.has(i) ? 1 : 0,
            vx: +(Math.random() * 2 - 1).toFixed(3), vy: +(Math.random() * 2 - 1).toFixed(3),
            ph: +Math.random().toFixed(3),
            dr: d.kind === 'run' ? (i % 2 ? -1 : 1) : 1,   // the herd splits in two: even lanes run left to right, odd lanes right to left
            x0: d.kind === 'run' ? +((i % 2 ? 1.2 : -0.2) + (i % 2 ? 1 : -1) * Math.floor(i / 2) * 0.07).toFixed(3) : 0,   // staggered start from each side
          });
        }
        const cat = di >= 3 && Math.random() < 0.4 ? { y: +rnd(0.2, 0.8).toFixed(3), dr: Math.random() < 0.5 ? 1 : -1, ph: +Math.random().toFixed(3), vx: +(Math.random() * 2 - 1).toFixed(3), vy: +(Math.random() * 2 - 1).toFixed(3) } : null;   // now and then a cat runs through turns 4 and 5; it is not a mouse and not counted
        return { n, show: d.show, input: INPUT, kind: d.kind, mice, cat };
      });
      let acc = 0;
      for (const t of turns) { t.start = acc; acc += t.show + t.input; t.end = acc; }
      cfg.turns = turns;
      r.guess = new Map();
      r.deadline = t0 + acc + 2000;
    } else if (g === 'thaihanh') {   // everyone slices an onion by tapping: each tap is a slice; a tap after the onion is gone cuts the hand and loses
      cfg.n = ri(40, 60); cfg.len = 30000; r.deadline = t0 + cfg.len + 300;   // the number of slices changes every game
      r.onion = new Map(ids.map(id => [id, { c: 0, fin: null, cut: null, last: -1e9, q: 0 }])); r.onAt = 0;
    } else if (g === 'mecung') {   // a random maze with ONE way out; everyone starts in the middle, the first out wins, nobody out in a minute = nobody is paid
      const N = 17, RD = 6, cells = new Uint8Array(N * N), seen = new Uint8Array(N * N), cx = (N - 1) / 2, cy = cx, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
      const stack = [[cx, cy]]; seen[cy * N + cx] = 1;   // a perfect maze (depth-first): exactly one road between any two cells
      while (stack.length) {
        const [x, y] = stack[stack.length - 1], opts = [];
        for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < N && ny < N && !seen[ny * N + nx]) opts.push(d); }
        if (!opts.length) { stack.pop(); continue; }
        const d = opts[ri(0, opts.length - 1)], nx = x + DX[d], ny = y + DY[d];
        cells[y * N + x] |= 1 << d; cells[ny * N + nx] |= 1 << ((d + 2) % 4); seen[ny * N + nx] = 1; stack.push([nx, ny]);
      }
      const dist = new Int16Array(N * N).fill(-1), bq = [[cx, cy]]; dist[cy * N + cx] = 0;   // how far every cell is from the middle by the road
      for (let i = 0; i < bq.length; i++) { const [x, y] = bq[i]; for (let d = 0; d < 4; d++) if (cells[y * N + x] & (1 << d)) { const nx = x + DX[d], ny = y + DY[d]; if (dist[ny * N + nx] < 0) { dist[ny * N + nx] = dist[y * N + x] + 1; bq.push([nx, ny]); } } }
      const cand = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x === 0 || y === 0 || x === N - 1 || y === N - 1) cand.push({ x, y, d: dist[y * N + x] });
      cand.sort((a, b) => b.d - a.d); const ex = cand[ri(0, 2)];   // the way out is at one of the three border cells farthest from the middle
      cells[ex.y * N + ex.x] |= 1 << (ex.y === 0 ? 0 : ex.x === N - 1 ? 1 : ex.y === N - 1 ? 2 : 3);   // a gap in the outer wall
      cfg.N = N; cfg.R = RD; cfg.cx = cx; cfg.cy = cy; cfg.len = 60000; r.deadline = t0 + cfg.len + 300;
      r.mz = { cells, N, R: RD, exit: [ex.x, ex.y], len: ex.d, pos: new Map(ids.map(id => [id, { x: cx, y: cy, q: 0, fin: null, tok: 4, tAt: Date.now() }])), sent: false, at: 0, won: false };
    } else if (g === 'ngoay') {   // pick a cat's ear: hold to push the stick in, let go to pull it out with what it caught; the innermost pellet sits right against the eardrum
      const n = ri(6, 8), p1 = rnd(0.22, 0.34), pn = 0.955;   // depth 0 = the ear's opening, 1 = the eardrum; the last pellet sits right against it
      const gm = 0.075, extra = pn - p1 - (n - 1) * gm, w = Array.from({ length: n - 1 }, () => Math.random() + 0.05), sw = w.reduce((x, y) => x + y, 0);   // every gap is at least 0.075, the rest of the length is shared out at random
      const ps = [p1]; for (let i = 0; i < n - 1; i++) ps.push(ps[i] + gm + extra * w[i] / sw);
      cfg.ps = ps.map(x => +x.toFixed(4)); cfg.n = n; cfg.speed = +rnd(0.16, 0.3).toFixed(3);   // the number of pellets and the stick's speed change every game
      cfg.t1 = 2500; cfg.t2 = 7000; cfg.limit = 15000; cfg.len = cfg.t2 + cfg.limit + 1500; r.deadline = t0 + cfg.len;   // the face 2.5 s, the cut-away 4.5 s, then the stick (15 s to start using it)
    } else if (g === 'nhotranh') {   // remember the print of the turn before: ten turns, 2 / 4 then 6 prints to choose from, all correct and quickest wins
      const sh = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = ri(0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; };
      const NT = 10, NP = 12, all9 = Array.from({ length: NP }, (_, i) => i), tops = [], opts = [[]];   // twelve prints in the game (HL_NT_PICS in js/hoilang/tro2.js: keep NP equal to its length)
      for (let t = 0; t < NT; t++) { let x; do { x = ri(0, NP - 1); } while (t && x === tops[t - 1]); tops.push(x); }   // ten prints on top, never the same one twice running
      for (let t = 1; t < NT; t++) { const right = tops[t - 1], n = t === 1 ? 2 : t === 2 ? 4 : 6; opts.push(sh([right, ...sh(all9.filter(x => x !== right)).slice(0, n - 1)])); }   // the right print among others picked at random
      cfg.tops = tops; cfg.opts = opts; cfg.limit = 30000; cfg.auto = 12000;   // 30 s from pressing Start; Start is pressed by itself at 12 s
      cfg.len = cfg.auto + cfg.limit + 1500; r.deadline = t0 + cfg.len;
      r.pz = new Map(ids.map(id => [id, { st: null, picks: [], ok: 0, fin: null }]));
    } else if (g === 'dhang') {   // count the mice left inside the burrow: three hide under it, then mice go in and out in four steps
      const GAP = 320, DUR = 1500, evs = [], cats = [];   // GAP between the mice of one step, DUR for one mouse to cross
      let t = 2300, inside = 3;   // the burrow lands over the three at 0.8 s and is down by 1.3 s; the first step is 1 s later
      const add = list => { let end = 0; for (const [k, n] of list) if (n > 0) { evs.push({ k, t, n }); end = Math.max(end, DUR + (n - 1) * GAP); } const at = t; t += end + 1000; return at; };
      const cat = at => { if (Math.random() < 0.5) cats.push({ t: at + ri(0, 900), dur: 2200, y: +rnd(0.04, 0.2).toFixed(3), dr: Math.random() < 0.5 ? 1 : -1 }); };
      const A = ri(3, 6); add([['in', A]]); inside += A;   // 3-6 walk in from the left
      const B = ri(2, Math.min(7, inside - 1)); add([['outR', B]]); inside -= B;   // 2-7 come out on the right
      const C = ri(1, 5), D = inside > 1 ? ri(1, Math.min(5, inside - 1)) : 0;   // some in and some out together
      cat(add([['in', C], ['outR', D]])); inside += C - D;
      const E = ri(1, 5), mo = inside - 1, F = mo > 0 ? ri(1, Math.min(4, mo)) : 0, G = mo - F > 0 ? ri(1, Math.min(3, mo - F)) : 0;   // in, out to the right and out down, all together
      cat(add([['in', E], ['outR', F], ['outD', G]])); inside += E - F - G;
      r.final = inside;   // always at least 1 left
      cfg.evs = evs; cfg.cats = cats; cfg.gap = GAP; cfg.dur = DUR; cfg.drop = 800; cfg.land = 1300; cfg.anim = t - 1000;
      cfg.len = cfg.anim + 7000; r.deadline = t0 + cfg.len;
    } else if (g === 'xep') {
      const perm = [1, 2, 3, 4, 5, 6, 7, 8, 9]; for (let i = 8; i > 0; i--) { const j = ri(0, i); [perm[i], perm[j]] = [perm[j], perm[i]]; }
      cfg.perm = perm; cfg.pen = T.XEP_PEN; r.deadline = t0 + T.XEP_LEN; r.prog = new Map(ids.map(id => [id, { c: 0, pen: 0, fin: null }]));
    } else if (g === 'mau') {
      cfg.rounds = Array.from({ length: T.MAU_N }, () => { const c = ri(0, 3); let w = ri(0, 3); if (w === c) w = (w + 1 + ri(0, 2)) % 4; return { w, c }; }); r.deadline = t0 + T.MAU_LEN;
      r.prog = new Map(ids.map(id => [id, { c: 0, ok: 0, at: 0, fin: false }]));
    } else if (g === 'tinh') {
      const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9), k = ri(0, 2); let expr, ans;
      if (k === 0) { expr = a + ' + ' + b + ' × ' + c; ans = a + b * c; } else if (k === 1) { expr = a + ' × ' + b + ' − ' + c; ans = a * b - c; } else { expr = '(' + a + ' + ' + b + ') × ' + c; ans = (a + b) * c; }
      const set = new Set([ans]); const cand = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, ans + 3, ans - 3, ans + 5, ans - 5, ans + 4, ans - 4]; for (const x of cand) { if (set.size >= 6) break; if (x > 0) set.add(x); }
      const opts = [...set]; for (let i = opts.length - 1; i > 0; i--) { const j = ri(0, i); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      cfg.expr = expr; cfg.opts = opts; cfg.lock = T.TINH_LOCK; r.ans = opts.indexOf(ans); r.deadline = t0 + T.TINH_LEN;
    } else if (g === 'dodan') {   // a multiple-choice question about đồng hồ pictures, craft villages or folk tales: first right answer wins
      if (!this.quizBag || !this.quizBag.length) { this.quizBag = QUIZ.map((_, i) => i); for (let i = this.quizBag.length - 1; i > 0; i--) { const j = ri(0, i); [this.quizBag[i], this.quizBag[j]] = [this.quizBag[j], this.quizBag[i]]; } }
      const row = QUIZ[this.quizBag.pop()], opts = row.slice(3).concat(row[2]).map(x => ({ x, ok: x === row[2] }));
      for (let i = opts.length - 1; i > 0; i--) { const j = ri(0, i); [opts[i], opts[j]] = [opts[j], opts[i]]; }
      cfg.q = row[1]; cfg.cat = QUIZ_GROUPS[row[0]] || ''; cfg.opts = opts.map(o => o.x); cfg.lock = T.TINH_LOCK; r.ans = opts.findIndex(o => o.ok); r.deadline = t0 + T.DODAN_LEN;
    } else if (g === 'lat') {
      const cards = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]; for (let i = 11; i > 0; i--) { const j = ri(0, i); [cards[i], cards[j]] = [cards[j], cards[i]]; }
      r.cards = cards; cfg.n = 12; r.deadline = t0 + T.LAT_LEN; r.prog = new Map(ids.map(id => [id, { open: [], matched: new Set(), pairs: 0, at: 0 }]));
    } else if (g === 'chen') {
      const ball = ri(0, 2), swaps = []; let pos = ball; for (let i = 0; i < T.CHEN_SWAPS; i++) { const a = ri(0, 2); let b = ri(0, 2); if (b === a) b = (a + 1 + ri(0, 1)) % 3; swaps.push([a, b]); if (pos === a) pos = b; else if (pos === b) pos = a; }
      cfg.ball = ball; cfg.swaps = swaps; cfg.show = T.CHEN_SHOW; cfg.swap = T.CHEN_SWAP; cfg.end = T.CHEN_SHOW + T.CHEN_SWAPS * T.CHEN_SWAP + 300; r.final = pos; r.deadline = t0 + cfg.end + T.CHEN_PICK;
    } else if (g === 'keoco') {   // tug of war: pick a side, then tap to pull; the stronger side's players share the pot
      cfg.pick = T.KEOCO_PICK; cfg.len = T.KEOCO_LEN; r.deadline = t0 + T.KEOCO_PICK + T.KEOCO_LEN + 500;
      r.team = new Map(); r.tap = new Map(); r.progAt = 0;
    }
  }
  giuaX(cfg, id, p) { const u = ((p / cfg.T[id] + cfg.phi[id]) % 2 + 2) % 2; return u < 1 ? u : 2 - u; }

  /* ---- input ---- */
  onAct(c, m) {
    const r = this.round, now = Date.now();
    if (!r || r.state !== 'run' || m.n !== r.n || !r.seated.has(c.id)) return;
    c.inRound = true;
    const lat = Math.max(0, Math.min(1500, c.rtt / 2));
    let at = +m.at;   // the browser's estimate of the server clock at the moment of the action; trusted only within what the measured latency allows
    if (!isFinite(at) || at > now + 30 || now - at > lat + 150) at = now - lat;
    this.act(r, c.id, m, Math.round(at - r.t0), now, false, lat);
  }
  live(r, o) { r.live.push(o); this.all({ t: 'in', n: r.n, ...o }); }
  onAck(r, id, pr) {   // tell a player how many slices the server has counted for them (q: how many taps of theirs it has seen)
    const c = this.conns.get(id); if (c) this.send(c, { t: 'onv', n: r.n, q: pr.q, c: pr.c, f: pr.fin !== null ? 1 : 0, x: pr.cut !== null ? 1 : 0 });
  }
  mzWin(r, id, pr) {   // the cells around a player (13 x 13, one hex digit each: the open sides; g = outside), sent only to that player
    const c = this.conns.get(id); if (!c) return; const z = r.mz, RD = z.R; let w = '';
    for (let dy = -RD; dy <= RD; dy++) for (let dx = -RD; dx <= RD; dx++) { const x = pr.x + dx, y = pr.y + dy; w += x >= 0 && y >= 0 && x < z.N && y < z.N ? z.cells[y * z.N + x].toString(16) : 'g'; }
    this.send(c, { t: 'mzv', n: r.n, x: pr.x, y: pr.y, q: pr.q, f: pr.fin !== null ? 1 : 0, w });
  }
  // one action by a person (validated above) or a bot, p = ms after t0
  act(r, id, a, p, now, bot, lat = 0) {
    const g = r.game, cfg = r.cfg, inp = r.inp; if (p < 0 && g !== 'minnum' && g !== 'boat' && g !== 'hang' && g !== 'nho') return;
    if (NEWG.has(g)) return this.actNew(r, id, a, p, lat);
    if (g === 'ten' || g === 'trong') {
      if (a.k !== 'p' || inp.has(id)) return; inp.set(id, { p }); this.live(r, { id, k: 'p' });
    } else if (g === 'pomelo') {
      if (a.k !== 'p' || inp.has(id)) return; const hit = p >= cfg.tf[id]; inp.set(id, { p, hit }); this.live(r, { id, k: 'p', p, hit });
    } else if (g === 'giua') {
      if (a.k !== 'p' || inp.has(id)) return; inp.set(id, { p }); this.live(r, { id, k: 'p', p });
    } else if (g === 'tuong') {
      if (a.k !== 'd' && a.k !== 'u') return;
      const ev = r.ev.get(id) || []; r.ev.set(id, ev); const holding = ev.length && ev[ev.length - 1][1] === 'd';
      if ((a.k === 'd') === !!holding || (ev.length && p < ev[ev.length - 1][0])) return;
      { const s = tuongSim(cfg, ev, Math.max(0, p)); if (s.caught !== null || s.fin !== null) return; }   // already caught or home at the moment of this action
      ev.push([p, a.k]); this.live(r, { id, k: a.k, p });
    } else if (g === 'balloon') {
      const s = inp.get(id) || {}; inp.set(id, s);
      if (a.k === 'd' && s.d === undefined) { s.d = p; this.live(r, { id, k: 'd', p }); }
      else if (a.k === 'u' && s.d !== undefined && s.u === undefined && !s.pop) {
        if (p - s.d >= r.thr[id]) { s.pop = s.d + r.thr[id]; this.live(r, { id, k: 'pop', p: s.pop }); }
        else { s.u = p; this.live(r, { id, k: 'u', p }); }
      }
    } else if (g === 'minnum') {
      const first = !inp.has(id), v = a.v | 0; if (v < 1 || v > cfg.max) return; inp.set(id, { v }); if (first) this.live(r, { id, k: 'v' });
    } else if (g === 'lantern') {
      if (a.k !== 'p' || inp.has(id)) return;
      const adj = bot ? p - (r.s - r.t0) : p - (r.s - r.t0) - lat, fs = adj < T.LAN_FS;
      inp.set(id, { rt: Math.round(adj), fs }); this.live(r, { id, k: 'p', fs });
    } else if (g === 'boat') {
      if (a.k !== 't' || p > T.BOAT_LEN + 350) return; const cur = inp.get(id) || { c: 0 }; inp.set(id, cur);
      const cap = Math.floor(T.BOAT_CPS * Math.max(0, p) / 1000) + 3; cur.c = Math.min(cap, cur.c + Math.max(0, Math.min(8, a.c | 0)));
    } else if (g === 'hang') {
      if (a.k !== 'h' || (a.i | 0) !== r.sub || !r.alive.has(id)) return; const phase = p - r.sub * cfg.slot; if (phase < 0 || phase > cfg.pick) return;
      const first = !r.picks.has(id); r.picks.set(id, a.v | 0); if (first) this.live(r, { id, k: 'h', i: r.sub });
    } else if (g === 'nho') {
      if (a.k !== 'm' || p < cfg.showEnd - 150) return; const pr = r.prog.get(id); if (!pr || pr.bad || pr.c >= cfg.seq.length) return;
      if ((a.v | 0) === cfg.seq[pr.c]) { pr.c++; pr.at = p; } else pr.bad = true;
      this.live(r, { id, k: 'm', c: pr.c, bad: pr.bad });
    }
  }
  // the nine newer games
  actNew(r, id, a, p, lat) {
    const g = r.game, cfg = r.cfg, inp = r.inp;
    if (g === 'chuot' || g === 'khac' || g === 'tinh' || g === 'dodan') {   // first right answer wins; a wrong tap locks you for a moment
      if (a.k !== 'p') return; const st = inp.get(id) || {}; if (st.rt !== undefined) return; if (st.lock !== undefined && p < st.lock) return;
      const start = g === 'chuot' ? r.s - r.t0 : 0, v = a.v | 0;
      const right = g === 'chuot' ? (v === cfg.hole && p >= start) : g === 'khac' ? v === cfg.odd : v === r.ans;   // tinh and dodan: the index of the right option
      if (right) { inp.set(id, { ...st, rt: Math.max(0, Math.round(p - start - lat)) }); this.live(r, { id, k: 'p' }); }
      else { const lk = g === 'chuot' ? T.CHUOT_LOCK : g === 'khac' ? T.KHAC_LOCK : T.TINH_LOCK; inp.set(id, { ...st, lock: p + lk, wrong: (st.wrong || 0) + 1 }); this.live(r, { id, k: 'w', lock: p + lk }); }
    } else if (g === 'hpb') {
      if (a.k !== 'v') return; const v = Math.max(0, Math.min(100, a.v | 0)), first = !inp.has(id); inp.set(id, { v, p }); if (first) this.live(r, { id, k: 'v' });
    } else if (g === 'thaihanh') {
      const pr = r.onion.get(id); if (!pr || pr.cut !== null || a.k !== 't' || p > cfg.len + 300) return;
      pr.q = a.q | 0;
      if (p - pr.last >= 40) {   // faster than that is not a hand
        pr.last = p;
        if (pr.fin !== null) pr.cut = p;   // one slice too many: the knife goes into the hand
        else { pr.c++; if (pr.c >= cfg.n) pr.fin = p; }
      }
      this.onAck(r, id, pr);
    } else if (g === 'mecung') {   // one step at a time; a client only learns the cells around itself, never the whole maze
      const pr = r.mz.pos.get(id); if (!pr || pr.fin !== null) return;
      if (a.k === 'v') { this.mzWin(r, id, pr); return; }
      if (a.k !== 'm') return;
      const z = r.mz, d = a.d | 0, now = Date.now(); pr.q = a.q | 0;
      pr.tok = Math.min(4, pr.tok + (now - pr.tAt) / 90); pr.tAt = now;   // at most about 11 steps a second
      if (d >= 0 && d < 4 && pr.tok >= 1) {
        pr.tok -= 1;
        if (z.cells[pr.y * z.N + pr.x] & (1 << d)) {
          pr.x += [0, 1, 0, -1][d]; pr.y += [-1, 0, 1, 0][d];
          if (pr.x < 0 || pr.y < 0 || pr.x >= z.N || pr.y >= z.N) { pr.fin = Math.max(0, p); if (!z.won) { z.won = true; r.deadline = Math.min(r.deadline, now + 350); } }   // out through the gap
        }
      }
      this.mzWin(r, id, pr);
    } else if (g === 'ngoay') {   // nothing about the depth or the time is sent to the others, only that this player is done
      const s = inp.get(id) || {}; inp.set(id, s);
      if (a.k === 'd' && s.d === undefined && p >= cfg.t2 - 150 && p <= cfg.t2 + cfg.limit + 300) s.d = p;
      else if (a.k === 'u' && s.d !== undefined && s.u === undefined && s.pierce === undefined) {
        if (cfg.speed * (p - s.d) / 1000 >= 1) s.pierce = s.d + 1000 / cfg.speed; else s.u = p;
        this.live(r, { id, k: 'x' });
      }
    } else if (g === 'nhotranh') {
      const pr = r.pz.get(id); if (!pr) return;
      if (a.k === 's') { if (pr.st === null) pr.st = p; return; }
      if (a.k !== 'c' || pr.st === null) return;
      const tn = a.tn | 0; if (tn !== pr.picks.length + 1 || tn >= cfg.tops.length || p - pr.st > cfg.limit + 300) return;   // in order, inside the 30 s
      const ok = cfg.opts[tn][a.v | 0] === cfg.tops[tn - 1]; pr.picks.push(ok); if (ok) pr.ok++; if (tn === cfg.tops.length - 1) pr.fin = Math.max(0, p - pr.st);
      this.live(r, { id, k: 'c', c: pr.picks.length });   // only how far along: never whether it was right
    } else if (g === 'dhang') {
      if (a.k !== 'v' || inp.has(id)) return; inp.set(id, { v: Math.max(0, Math.min(60, a.v | 0)), p }); this.live(r, { id, k: 'v' });
    } else if (g === 'dem') {
      const t = a.tn | 0;
      if (a.k !== 'v' || t < 0 || t >= cfg.turns.length) return;
      const turn = cfg.turns[t], pt = p - turn.start;
      if (pt < turn.show - 100 || pt > turn.show + turn.input) return;   // only during this turn's input phase
      let gu = r.guess.get(id); if (!gu) { gu = []; r.guess.set(id, gu); }
      if (gu[t] !== undefined) return;   // one guess per turn
      gu[t] = Math.max(0, Math.min(99, a.v | 0));
      this.live(r, { id, k: 'v', t });
    } else if (g === 'xep') {
      if (a.k !== 't') return; const pr = r.prog.get(id); if (!pr || pr.fin !== null) return;
      if ((a.v | 0) === pr.c + 1) { pr.c++; if (pr.c === 9) pr.fin = p; } else pr.pen++;
      this.live(r, { id, k: 'm', c: pr.c, pen: pr.pen, fin: pr.fin !== null });
    } else if (g === 'mau') {
      if (a.k !== 'a') return; const pr = r.prog.get(id); if (!pr || pr.fin || (a.i | 0) !== pr.c) return;
      if ((a.v | 0) === cfg.rounds[pr.c].c) pr.ok++; pr.c++; pr.at = p; if (pr.c >= cfg.rounds.length) pr.fin = true;
      this.live(r, { id, k: 'm', c: pr.c });
    } else if (g === 'lat') {
      if (a.k !== 'f') return; const pr = r.prog.get(id), i = a.i | 0, c = this.conns.get(id); if (!pr || !c || i < 0 || i > 11 || pr.matched.has(i) || pr.open.includes(i) || pr.open.length >= 2 || pr.pairs >= 6) return;
      if (pr.open.length === 0) { pr.open = [i]; this.send(c, { t: 'flip', n: r.n, i, v: r.cards[i] }); }
      else { const j = pr.open[0]; if (r.cards[j] === r.cards[i]) { pr.matched.add(i); pr.matched.add(j); pr.pairs++; pr.at = p; pr.open = []; this.send(c, { t: 'flip', n: r.n, i, v: r.cards[i], m: j }); this.live(r, { id, k: 'm', c: pr.pairs }); } else { pr.open = []; this.send(c, { t: 'flip', n: r.n, i, v: r.cards[i], bad: j }); } }
    } else if (g === 'chen') {
      if (a.k !== 'p' || inp.has(id) || p < cfg.end - 100) return; inp.set(id, { v: Math.max(0, Math.min(2, a.v | 0)), p }); this.live(r, { id, k: 'p' });
    } else if (g === 'keoco') {   // pick a side (once, during the pick phase), then tap to pull
      if (a.k === 'side') {
        if (p > cfg.pick || (a.v !== 0 && a.v !== 1) || r.team.has(id)) return;
        r.team.set(id, a.v); this.live(r, { id, k: 'side', v: a.v });
      } else if (a.k === 't') {
        if (p < cfg.pick || p > cfg.pick + T.KEOCO_LEN + 350 || !r.team.has(id)) return;
        const cap = Math.floor(T.KEOCO_CPS * Math.max(0, p - cfg.pick) / 1000) + 3;
        r.tap.set(id, Math.min(cap, (r.tap.get(id) || 0) + Math.max(0, Math.min(8, a.c | 0))));
      }
    }
  }
  gameTick(r, now) {
    const g = r.game, p = now - r.t0;
    if (g === 'thaihanh') {
      if (p > 0 && now - r.onAt >= 400) { r.onAt = now; const o = {}; for (const [id, pr] of r.onion) o[id] = pr.cut !== null ? -1 - pr.c : pr.c; this.all({ t: 'prog', n: r.n, p: o }); }   // how far everybody is (a negative number: cut), as in the boat race
      let e0 = null; for (const pr of r.onion.values()) if (pr.fin !== null && pr.cut === null && (e0 === null || pr.fin < e0)) e0 = pr.fin;
      if (e0 !== null && p >= e0 + 1500) r.deadline = Math.min(r.deadline, now);   // the first one done keeps 1.5 s to stop slicing, then the round ends
      let lc = null, all = true; for (const pr of r.onion.values()) { if (pr.cut === null) all = false; else if (lc === null || pr.cut > lc) lc = pr.cut; }
      if (all && lc !== null && p >= lc + 2500) r.deadline = Math.min(r.deadline, now);   // everybody cut: a moment to watch the wailing, then the result
    }
    if (g === 'mecung') {
      const z = r.mz;
      if (!z.sent && p >= 0) { z.sent = true; for (const [id, pr] of z.pos) this.mzWin(r, id, pr); }
      if (p > 0 && now - z.at >= 200) { z.at = now; const o = {}; for (const [id, pr] of z.pos) o[id] = [pr.x, pr.y, pr.fin !== null ? 1 : 0]; this.all({ t: 'mzp', n: r.n, p: o }); }   // where everybody is, five times a second
    }
    if (g === 'ngoay') {   // still holding when the stick reaches the eardrum: it goes through
      for (const [id, s] of r.inp) if (s.d !== undefined && s.u === undefined && s.pierce === undefined && p >= s.d + 1000 / r.cfg.speed + (this.conns.get(id) ? Math.min(600, this.conns.get(id).rtt / 2) + 150 : 120)) { s.pierce = s.d + 1000 / r.cfg.speed; this.live(r, { id, k: 'x' }); }
    }
    if (g === 'balloon') {
      for (const [id, s] of r.inp) if (s.d !== undefined && s.u === undefined && !s.pop && p >= s.d + r.thr[id] + (this.conns.get(id) ? Math.min(600, this.conns.get(id).rtt / 2) + 150 : 120)) { s.pop = s.d + r.thr[id]; this.live(r, { id, k: 'pop', p: s.pop }); }
    } else if (g === 'lantern' || g === 'chuot') {
      if (!r.sent && now >= r.s) { r.sent = true; this.all({ t: 'go', n: r.n, hole: g === 'chuot' ? r.cfg.hole : undefined }); }
    } else if (g === 'boat') {
      if (now - r.progAt >= 500 && p > 0) { r.progAt = now; const o = {}; for (const [id, s] of r.inp) o[id] = s.c; this.all({ t: 'prog', n: r.n, p: o }); }
    } else if (g === 'keoco') {
      if (!r.teamsDone && p >= r.cfg.pick) {   // pick phase over: the undecided join the smaller side (random on a tie)
        r.teamsDone = true;
        const cnt = [0, 0];
        for (const s of r.team.values()) if (s === 0 || s === 1) cnt[s]++;
        for (const id of this.ids(r)) {
          if (r.team.has(id)) continue;
          const v = cnt[0] === cnt[1] ? (Math.random() < .5 ? 0 : 1) : (cnt[0] < cnt[1] ? 0 : 1);
          r.team.set(id, v); cnt[v]++;
          this.live(r, { id, k: 'side', v });
        }
      }
      if (now - r.progAt >= 500 && p > r.cfg.pick) { r.progAt = now; const o = {}; for (const [id, c] of r.tap) o[id] = c; this.all({ t: 'prog', n: r.n, p: o }); }
    } else if (g === 'hang') this.hangTick(r, p);
  }
  hangTick(r, p) {
    const cfg = r.cfg;
    while (r.sub < cfg.rounds && r.alive.size > 1 && p >= r.sub * cfg.slot + cfg.pick) {
      const i = r.sub, alive = [...r.alive], cnt = new Array(cfg.holes).fill(0);
      for (const id of alive) { const v = r.picks.get(id); if (v !== undefined && v >= 0 && v < cfg.holes) cnt[v]++; }
      let cat; if (Math.random() < .6) { const mx = Math.max(...cnt), c2 = cnt.map((n, v) => n === mx ? v : -1).filter(v => v >= 0); cat = pick(c2); } else cat = ri(0, cfg.holes - 1);
      let out = alive.filter(id => r.picks.get(id) === cat || r.picks.get(id) === undefined);
      if (out.length === alive.length) out = [];   // the cat finds nobody if it would find everybody
      for (const id of out) r.alive.delete(id); for (const id of r.alive) r.survived.set(id, i + 1);
      const picks = {}; for (const id of alive) picks[id] = r.picks.get(id) ?? -1;
      r.holes.push({ i, cat, picks, out });
      this.all({ t: 'hole', n: r.n, i, cat, picks, out });
      r.picks = new Map(); r.sub++;
    }
    // one mouse left: end after the last reveal instead of waiting for the remaining rounds
    if (r.sub > 0 && r.alive.size <= 1) r.deadline = Math.min(r.deadline, r.t0 + r.sub * cfg.slot + 100);
  }

  /* ---- ending a round ---- */
  allDone(r) {
    const g = r.game, ids = this.ids(r);
    if (g === 'ten' || g === 'trong' || g === 'pomelo' || g === 'giua') return ids.every(id => r.inp.has(id));
    if (g === 'balloon') return ids.every(id => { const s = r.inp.get(id); return s && (s.u !== undefined || s.pop); });
    if (g === 'lantern') return r.sent && ids.every(id => r.inp.has(id));
    if (g === 'tuong') { const e = Math.min(T.TUONG_LEN, Date.now() - r.t0); return ids.every(id => { const s = tuongSim(r.cfg, r.ev.get(id) || [], e); return s.caught !== null || s.fin !== null; }); }
    if (g === 'nho') return ids.every(id => { const p = r.prog.get(id); return p.bad || p.c >= r.cfg.seq.length; });
    if (g === 'hang') return false;   // ends at its deadline (after the last reveal)
    if (g === 'chuot') return r.sent && ids.every(id => { const s = r.inp.get(id); return s && s.rt !== undefined; });
    if (g === 'khac' || g === 'tinh' || g === 'dodan') return ids.every(id => { const s = r.inp.get(id); return s && s.rt !== undefined; });
    if (g === 'dem' || g === 'chen' || g === 'dhang') return ids.every(id => r.inp.has(id));
    if (g === 'nhotranh') return ids.every(id => r.pz.get(id).fin !== null);
    if (g === 'ngoay') return ids.every(id => { const s = r.inp.get(id); return s && (s.u !== undefined || s.pierce !== undefined); });
    if (g === 'xep') return ids.every(id => r.prog.get(id).fin !== null);
    if (g === 'mau') return ids.every(id => r.prog.get(id).fin);
    if (g === 'lat') return ids.every(id => r.prog.get(id).pairs >= 6);
    return false;
  }
  rows(r) {
    const g = r.game, ids = this.ids(r), cfg = r.cfg, rows = [];
    const rank = (list, better) => { list.sort(better); list.forEach((x, i) => { x.rank = i + 1; }); return list; };
    if (g === 'ten' || g === 'trong') {
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); (s ? ok : no).push(s ? { id, v: s.p - cfg.target } : { id, v: null }); }
      return [...rank(ok, (a, b) => Math.abs(a.v) - Math.abs(b.v)), ...no];
    }
    if (g === 'pomelo') {
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s && !s.hit) ok.push({ id, v: 1 - (s.p / cfg.tf[id]) ** 2, p: s.p }); else no.push({ id, v: null, hit: true }); }
      return [...rank(ok, (a, b) => a.v - b.v), ...no];
    }
    if (g === 'giua') {
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s) ok.push({ id, v: Math.abs(this.giuaX(cfg, id, s.p) - .5), p: s.p }); else no.push({ id, v: null }); }
      return [...rank(ok, (a, b) => a.v - b.v), ...no];
    }
    if (g === 'tuong') {
      const fin = [], alive = [], caught = [];
      for (const id of ids) { const s = tuongSim(cfg, r.ev.get(id) || [], T.TUONG_LEN); if (s.fin !== null) fin.push({ id, v: s.fin, fin: true }); else if (s.caught !== null) caught.push({ id, v: null, pos: s.pos, caught: true }); else alive.push({ id, v: null, pos: s.pos }); }
      rank(fin, (a, b) => a.v - b.v); const al = rank(alive.filter(x => x.pos > 0), (a, b) => b.pos - a.pos); al.forEach(x => { x.rank += fin.length; });
      return [...fin, ...al, ...alive.filter(x => !(x.pos > 0)), ...caught];
    }
    if (g === 'balloon') {
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s && s.u !== undefined) ok.push({ id, v: s.u - s.d }); else no.push({ id, v: null, pop: !!(s && s.pop), thr: r.thr[id] }); }
      return [...rank(ok, (a, b) => b.v - a.v), ...no];
    }
    if (g === 'minnum') {
      const cnt = new Map(); for (const id of ids) { const s = r.inp.get(id); if (s) cnt.set(s.v, (cnt.get(s.v) || 0) + 1); }
      const uni = [], dup = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (!s) no.push({ id, v: null }); else if (cnt.get(s.v) === 1) uni.push({ id, v: s.v }); else dup.push({ id, v: s.v, dup: true }); }
      return [...rank(uni, (a, b) => a.v - b.v), ...dup, ...no];
    }
    if (g === 'lantern') {
      const ok = [], fs = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (!s) no.push({ id, v: null }); else if (s.fs) fs.push({ id, v: null, fs: true, rt: s.rt }); else ok.push({ id, v: s.rt }); }
      return [...rank(ok, (a, b) => a.v - b.v), ...fs, ...no];
    }
    if (g === 'boat') {
      const l = ids.map(id => ({ id, v: (r.inp.get(id) || { c: 0 }).c })); return rank(l, (a, b) => b.v - a.v);
    }
    if (g === 'hang') {
      const l = ids.map(id => ({ id, v: r.survived.get(id), alive: r.alive.has(id) })); return rank(l, (a, b) => (b.alive - a.alive) || (b.v - a.v));
    }
    if (g === 'nho') {
      const l = ids.map(id => { const p = r.prog.get(id); return { id, v: p.c, bad: p.bad, at: p.at }; }); rank(l, (a, b) => (b.v - a.v) || (a.at - b.at)); return l;
    }
    if (g === 'chuot' || g === 'khac' || g === 'tinh' || g === 'dodan') {
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s && s.rt !== undefined) ok.push({ id, v: s.rt }); else no.push({ id, v: null, wrong: s ? s.wrong || 0 : 0 }); }
      return [...rank(ok, (a, b) => a.v - b.v), ...no];
    }
    if (g === 'hpb') {
      const list = ids.filter(id => r.inp.has(id)), avg = list.length ? list.reduce((a, id) => a + r.inp.get(id).v, 0) / list.length : 0, target = avg * 2 / 3;
      r.xtra = { avg: +avg.toFixed(2), target: +target.toFixed(2) };
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s) ok.push({ id, v: s.v, d: Math.abs(s.v - target) }); else no.push({ id, v: null }); }
      return [...rank(ok, (a, b) => a.d - b.d), ...no];
    }
    if (g === 'thaihanh') {   // done with the onion and unhurt, quickest first; the others by how many slices they made
      const fin = [], rest = [];
      for (const id of ids) { const pr = r.onion.get(id); if (pr.fin !== null && pr.cut === null) fin.push({ id, v: pr.fin, c: pr.c }); else rest.push({ id, v: null, c: pr.c, cut: pr.cut !== null }); }
      rank(fin, (a, b) => a.v - b.v); const rr = rank(rest, (a, b) => b.c - a.c); rr.forEach(x => { x.rank += fin.length; });
      return [...fin, ...rr];
    }
    if (g === 'mecung') {   // out first wins
      const fin = [], no = [];
      for (const id of ids) { const pr = r.mz.pos.get(id); if (pr.fin !== null) fin.push({ id, v: pr.fin }); else no.push({ id, v: null }); }
      rank(fin, (a, b) => a.v - b.v); return [...fin, ...no];
    }
    if (g === 'ngoay') {   // the pellets the stick brought out; a pierced eardrum or no try counts none
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s && s.u !== undefined) { const depth = r.cfg.speed * (s.u - s.d) / 1000; ok.push({ id, v: r.cfg.ps.filter(x => x <= depth).length, depth: +depth.toFixed(3) }); } else no.push({ id, v: 0, pierce: !!(s && s.pierce !== undefined) }); }
      return [...rank(ok, (a, b) => b.v - a.v), ...no];
    }
    if (g === 'nhotranh') {   // everything right and quickest first; the rest by how many were right
      const all = [], rest = [];
      for (const id of ids) { const pr = r.pz.get(id); if (pr.fin !== null && pr.ok === r.cfg.tops.length - 1) all.push({ id, v: pr.fin, c: pr.ok }); else rest.push({ id, v: null, c: pr.ok, n: pr.picks.length }); }
      rank(all, (a, b) => a.v - b.v); const rr = rank(rest, (a, b) => b.c - a.c); rr.forEach(x => { x.rank += all.length; });
      return [...all, ...rr];
    }
    if (g === 'dhang') {
      const fin = r.final; r.xtra = { final: fin };
      const ok = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (s) ok.push({ id, v: s.v, d: Math.abs(s.v - fin) }); else no.push({ id, v: null }); }
      return [...rank(ok, (a, b) => a.d - b.d), ...no];
    }
    if (g === 'dem') {
      const actual = cfg.turns.map(t => t.n), total = actual.reduce((a, b) => a + b, 0);
      r.xtra = { turns: actual, total };
      const ok = [], no = [];
      for (const id of ids) {
        const gu = r.guess.get(id) || []; let sum = 0, cnt = 0;
        for (let t = 0; t < cfg.turns.length; t++) if (gu[t] !== undefined) { sum += gu[t]; cnt++; }
        if (!cnt) no.push({ id, v: null });
        else ok.push({ id, v: sum, d: Math.abs(sum - total), cnt });
      }
      return [...rank(ok, (a, b) => a.d - b.d), ...no];
    }
    if (g === 'xep') {
      const fin = [], rest = [];
      for (const id of ids) { const pr = r.prog.get(id); if (pr.fin !== null) fin.push({ id, v: pr.fin + pr.pen * T.XEP_PEN, pen: pr.pen }); else rest.push({ id, v: null, c: pr.c, pen: pr.pen }); }
      rank(fin, (a, b) => a.v - b.v); const rr = rank(rest, (a, b) => b.c - a.c || a.pen - b.pen); rr.forEach(x => { x.rank += fin.length; });
      return [...fin, ...rr];
    }
    if (g === 'mau') {
      const l = ids.map(id => { const pr = r.prog.get(id); return { id, v: pr.ok, at: pr.fin ? pr.at : T.MAU_LEN + (r.cfg.rounds.length - pr.c) * 5000, done: pr.c }; });
      return rank(l, (a, b) => b.v - a.v || a.at - b.at);
    }
    if (g === 'lat') {
      const l = ids.map(id => { const pr = r.prog.get(id); return { id, v: pr.pairs, at: pr.at }; });
      return rank(l, (a, b) => b.v - a.v || a.at - b.at);
    }
    if (g === 'chen') {
      const ok = [], bad = [], no = [];
      for (const id of ids) { const s = r.inp.get(id); if (!s) no.push({ id, v: null }); else if (s.v === r.final) ok.push({ id, v: s.v, p: s.p, right: true }); else bad.push({ id, v: s.v, wrong: true }); }
      return [...rank(ok, (a, b) => a.p - b.p), ...bad, ...no];
    }
    if (g === 'keoco') {   // team totals decide; rows stay per player for the result screen
      const t = [0, 0]; for (const [id, c] of r.tap) { const s = r.team.get(id); if (s === 0 || s === 1) t[s] += c; }
      r.kfinal = t;
      const l = ids.map(id => ({ id, v: r.tap.get(id) || 0, team: r.team.has(id) ? r.team.get(id) : -1 }));
      return rank(l, (a, b) => b.v - a.v);
    }
    return rows;
  }
  // who shares the pot: everybody with the same winning result (owner, 2026-10-19: "có thể share tiền nếu cùng kết quả đúng")
  winnersOf(r, rows) {
    const g = r.game, first = rows.find(x => x.rank === 1); if (!first) return [];
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    if (g === 'hang') return rows.filter(x => x.alive).map(x => x.id);
    if (g === 'minnum') return rows.filter(x => x.rank === 1 && !x.dup && x.v !== null).map(x => x.id);
    if (g === 'ten' || g === 'trong') return first.v === null ? [] : rows.filter(x => x.v !== null && eq(Math.abs(x.v), Math.abs(first.v))).map(x => x.id);
    if (g === 'nho') return first.v > 0 ? rows.filter(x => x.v === first.v && x.at === first.at).map(x => x.id) : [];   // most right, then the earliest; only the very same result shares
    if (g === 'chen') return first.right ? rows.filter(x => x.right && x.p === first.p).map(x => x.id) : [];   // right and quickest; only the very same moment shares
    if (g === 'boat') return first.v > 0 ? rows.filter(x => x.v === first.v).map(x => x.id) : [];
    if (g === 'tuong') return first.fin ? rows.filter(x => x.fin && x.v === first.v).map(x => x.id) : [first.id];
    if (g === 'mau' || g === 'lat') return first.v > 0 ? rows.filter(x => x.v === first.v && x.at === first.at).map(x => x.id) : [];
    if ((g === 'dem' || g === 'dhang') && (first.v === null || first.d !== 0)) return [];   // only an exact total wins: nobody guesses it, nobody is paid
    if (g === 'hpb' || g === 'dem' || g === 'dhang') return first.v === null ? [] : rows.filter(x => x.v !== null && eq(x.d, first.d)).map(x => x.id);
    if (g === 'thaihanh') return first.v === null ? [] : rows.filter(x => x.v === first.v).map(x => x.id);
    if (g === 'mecung') return first.v === null ? [] : rows.filter(x => x.v === first.v).map(x => x.id);
    if (g === 'ngoay') return first.v > 0 ? rows.filter(x => x.v === first.v).map(x => x.id) : [];   // most pellets wins, the same number shares
    if (g === 'xep' || g === 'nhotranh') return first.v === null ? [] : rows.filter(x => x.v === first.v).map(x => x.id);
    if (g === 'chuot' || g === 'khac' || g === 'tinh' || g === 'dodan' || g === 'lantern') return first.v === null ? [] : rows.filter(x => x.v === first.v).map(x => x.id);
    if (g === 'keoco') {   // the stronger side's players share the whole pot: each nets the losing side's stakes, split evenly
      const t = r.kfinal || [0, 0];
      if (t[0] === t[1]) return [];   // a tie: no winners, nobody's stake moves
      const ws = t[0] > t[1] ? 0 : 1;
      return rows.filter(x => x.team === ws).map(x => x.id);
    }
    return rows.filter(x => x.rank === 1 && x.v !== null && eq(x.v, first.v)).map(x => x.id);   // pomelo, giua, balloon
  }
  finish(r) {
    const rows = this.rows(r), N = r.seated.size + r.bots.size, pot = r.solo ? 0 : T.STAKE * N, g = r.game;
    let winners = this.winnersOf(r, rows);
    if (r.solo) winners = [];
    const winner = winners[0] || null, share = winners.length ? Math.floor(pot / winners.length) : 0;
    const net = {}, stat = [];
    for (const c of r.seated.values()) {
      if (winners.length) net[c.id] = winners.includes(c.id) ? share - T.STAKE : -T.STAKE;
      // idle people are rested after two empty rounds, so nobody keeps paying a stake for sitting still
      if (c.inRound) c.miss = 0; else if (++c.miss >= 2) { c.idle = true; this.send(c, { t: 'idle' }); }
      stat.push(c);
    }
    this.noteRound(r);
    r.state = 'result'; r.next = Date.now() + T.RESULT;
    r.result = { rows, winner, winners, share, pot, N, net };
    this.all({ t: 'result', n: r.n, game: g, rows, winner, winners, share, pot, N, net, next: r.next, extra: g === 'hang' ? { holes: r.holes } : g === 'balloon' ? { thr: r.thr } : g === 'lantern' ? { s: r.s - r.t0 } : g === 'chen' ? { final: r.final } : g === 'dodan' ? { a: r.ans } : g === 'hpb' || g === 'dem' || g === 'dhang' ? r.xtra : g === 'keoco' ? { teams: r.kfinal } : undefined });
    if (!r.solo) this.record(r, stat, winners, net);
    this.all({ t: 'players', players: this.playerList() });
  }
  async record(r, cs, winners, net) {
    const keys = {};
    for (const c of cs) {
      const s = await this.getStats(c.dev); s.n = c.name; s.r++;
      const pb = {}; s.p = s.p || {}; for (const per of PERS) { const k = pkey(per); if (!s.p[per] || s.p[per].k !== k) s.p[per] = { k, r: 0, w: 0, won: 0, lost: 0 }; pb[per] = s.p[per]; pb[per].r++; }
      const gg = s.g[r.game] || (s.g[r.game] = [0, 0, 0, 0]);   // rounds, wins, won, lost in this game
      gg[0]++;
      if (winners.length) { if (winners.includes(c.id)) { s.w++; gg[1]++; s.won += net[c.id]; gg[2] += net[c.id]; for (const per of PERS) { pb[per].w++; pb[per].won += net[c.id]; } } else { s.lost += T.STAKE; gg[3] += T.STAKE; for (const per of PERS) pb[per].lost += T.STAKE; } }
      keys['u:' + c.dev] = s; this.send(c, { t: 'stat', stat: this.pubStat(s) });
    }
    for (const k of Object.keys(keys)) if (TESTDEV.test(k.slice(2))) delete keys[k];
    if (Object.keys(keys).length) this.later(keys);
    this.tops = null;
  }
}
