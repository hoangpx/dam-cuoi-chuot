/* Title → chapter picker → album, the end-screen buttons, and input that is routed to the active chapter. */

// Đời: a different game by the same owner, not a chapter and not about the mouse wedding; asks before leaving
const DOI_CARD = false;   // tạm ẩn (chủ game, 2026-12-21)
const DOI_URL = 'https://doi.damcuoichuot.com/';
function doiCard() {
  const b = document.createElement('button');
  b.className = 'card doi-card';   // styled like the Đời login screen (css/base.css .doi-card)
  b.innerHTML = `<div class="dk">${lg('Thành phố không bao giờ ngủ', 'The city that never sleeps')}</div><div class="dl">ĐỜI</div><p class="cd">${lg('Game khác, không thuộc Đám Cưới Chuột. Nhập vai đường phố, dành cho người lớn.', 'Another game, not part of Đám Cưới Chuột. A street role-playing game for adults.')}</p><span class="dg">${lg('Game khác · 16+', 'Another game · 16+')}</span>`;
  b.addEventListener('click', () => { $('#doiAsk').hidden = false; setTimeout(() => $('#doiNo').focus(), 30); });
  return b;
}
$('#doiNo').addEventListener('click', () => { $('#doiAsk').hidden = true; });
$('#doiGo').addEventListener('click', () => { $('#doiAsk').hidden = true; trackSend('game-doi'); window.open(DOI_URL, '_blank', 'noopener'); });
function showChapters() {
  trackLeave(); S.mode = 'chapters'; hideChapterHuds();
  $('#title').hidden = true; $('#end').hidden = true; $('#album').hidden = true; $('#chapters').hidden = false;
  $('#hud').hidden = true; $('#abil').hidden = true; $('#pad').hidden = true;
  document.documentElement.style.setProperty('--paper', PAPERS.yellow.css);
  AU.setQuiet(true);
  const box = $('#chapCards'); box.textContent = '';
  // a chapter can be held back (locked()), e.g. still being made: shown greyed and closed
  const cards = CHAPTERS.filter(c => !(c.hidden && c.hidden())).map(c => { const lk = !!(c.locked && c.locked()); return { ...c.card, ch: c.id, prog: lk ? (c.lockText || lg('Sắp mở', 'Coming soon')) : c.progress(), locked: lk }; });   // hidden(): not shown at all yet
  cards.forEach(c => {
    const b = document.createElement('button');
    b.className = 'card'; b.dataset.ch = c.ch; b.style.background = c.bg; b.disabled = !!c.locked;
    b.innerHTML = `<div class="num">${c.num}</div><div class="ch">${c.han}</div><b>${c.name}</b><p class="cd">${c.desc}</p><span class="st">${c.prog}</span>`;
    b.addEventListener('click', () => { if (c.locked) return; if (IS_EN && !LANG_READY.has(c.ch)) toast(tr('This chapter is still in Vietnamese. A translation is coming soon!'), 3.6); const ch = chapterById(c.ch); if (ch.direct) { trackSend('mo/chuong-' + c.ch); ch.direct(); } else showAlbum(c.ch); });   // direct(): a chapter with no album starts straight away
    box.appendChild(b);
  });
  try { if (DOI_CARD && !instAndroidApp()) box.appendChild(doiCard()); } catch (e) {}   // a separate adult game, web only (not in the Android or iOS app)
  setTimeout(() => { const f = $('#chapCards .card:not([disabled])'); f && f.focus(); }, 30);
  setTimeout(() => { if (S.mode === 'chapters' && typeof instPeek === 'function') instPeek(); }, 1500);   // the mouse asks about the home screen
}
function showAlbum(id) {
  const c = chapterById(id) || coverChapter();
  trackLeave(); if (S.mode === 'chapters') trackSend('mo/chuong-' + c.id);   // picked from the chapter list
  S.chapter = c.id; S.mode = 'album'; hideChapterHuds();
  c.album();
  $('#title').hidden = true; $('#end').hidden = true; $('#chapters').hidden = true; $('#album').hidden = false;
  $('#hud').hidden = true; $('#abil').hidden = true; $('#pad').hidden = true;
  AU.setQuiet(true);
  setTimeout(() => { const f = $('#cards .card:not([disabled])'); f && f.focus(); }, 30);
  setTimeout(() => { if (S.mode === 'album' && typeof instPeek === 'function') instPeek(); }, 1500);
}
$('#bChap').addEventListener('click', showChapters);
$('#bChapTop').addEventListener('click', showChapters);
$('#bStart').addEventListener('click', () => { AU.init(); showChapters(); });
$('#bNext').addEventListener('click', () => chapterById(S.chapter).next());
$('#bAlbum').addEventListener('click', () => showAlbum(S.chapter));
$('#bRetry').addEventListener('click', () => chapterById(S.chapter).retry());
$('#howTx').textContent = isTouch ? lg('Giữ ◀ ▶ để đi · chạm vào tranh, giữ ngón tay để kéo', 'Hold ◀ ▶ to walk · tap the picture, hold to drag') : lg('← → để đi · bấm chuột để chạm, giữ chuột để kéo', '← → to walk · click to touch, hold to drag');

/* ---------- the global sound switch (owner, 2026-10-13) ----------
   A speaker button next to the language flag on the chapter list (#bSound, moved into the sheet here) plus the M key
   anywhere: mutes music and effects together (AU.setMuted, kept in 'dcc.mute'). */
function soundShow() {
  const b = $('#bSound'), m = AU.isMuted();
  b.classList.toggle('muted', m); b.setAttribute('aria-pressed', String(m));
  const t = m ? lg('Bật tiếng', 'Sound on') : lg('Tắt tiếng', 'Sound off');
  b.setAttribute('aria-label', t); b.title = t + ' (M)';
}
function soundToggle() { AU.init(); AU.setMuted(!AU.isMuted()); soundShow(); if (!AU.isMuted()) AU.tap(); }
{ const sh = $('#chapters .sheet'); if (sh) sh.appendChild($('#bSound')); }
$('#bSound').addEventListener('click', e => { e.stopPropagation(); soundToggle(); $('#bSound').blur(); });
$('#bSound').addEventListener('pointerdown', e => e.stopPropagation());
soundShow();

/* ---------- input routing ---------- */
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => AU.init(), true);   // any of these may unlock audio (iOS wants touchend)
addEventListener('keydown', e => {
  if (S.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); AU.init(); showChapters(); return; }
  if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) { soundToggle(); return; }
  const c = activeChapter(); if (c.key) c.key(e);
});
for (const [ev, k] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up']])
  cv.addEventListener(ev, e => { const p = activeChapter().pointer; if (p && p[k]) p[k](e); });

{
  let lastTouch = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    if (now - lastTouch < 350) { e.preventDefault(); const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled) b.click(); }
    lastTouch = now;
  }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
}
