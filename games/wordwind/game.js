/* Wordwind: swipe the letters on the wheel to spell words and fill the crossword. */
(function () {
  'use strict';
  const C = Core; let ctx; const F = 'Nunito'; const LV = window.WORDWIND_LEVELS;
  const DICT = { en: {
    title: 'Wordwind', play: 'Play', level: 'Level {n}', tut: 'Swipe across the letters to make a word', tut2: 'Find every word to fill the puzzle', already: 'Already found', bonus: 'Bonus word +1', notWord: 'Not in this puzzle',
    win: 'Puzzle solved!', next: 'Next level', home: 'Home', paused: 'Paused', resume: 'Resume', restart: 'Restart', coinsAd: 'Watch ad: +25 coins', needCoins: 'Hints cost 25 coins', reward: '+{n} coins', bonusFound: 'Bonus words: {n}', chapter: '{c}',
    c0: 'Morning Breeze', c1: 'Meadow Wind', c2: 'Sea Gusts', c3: 'Desert Drift', c4: 'Mountain Air', c5: 'Night Sky', c6: 'Aurora', c7: 'Storm Front', c8: 'Blossom Wind', c9: 'Golden Hour', solvedAll: 'You solved every puzzle! New rounds start again from the first level.',
  } };
  const THEMES = [['#ffd9a8', '#ff9e7a', '#ffb88a', '#d9735a'], ['#c9f0b6', '#72c472', '#9fdc8f', '#4d9d58'], ['#b8e6ff', '#4aa3df', '#7cc4ec', '#2c7cb7'], ['#ffe6a6', '#e7a24b', '#f2c06e', '#c07c33'], ['#d9e4f2', '#7f97c4', '#a7b9d9', '#5b6f9c'], ['#3b3f8f', '#141737', '#2a2e6b', '#0b0d26'], ['#24365e', '#0d1830', '#2fbf8f', '#1a2a4a'], ['#9aa6b8', '#4b5568', '#76839a', '#343c4c'], ['#ffd6e7', '#e889b2', '#f7b2cf', '#c96592'], ['#ffe8b0', '#f0a64a', '#f9c977', '#c8772a']];
  const HINT = 25; let S = {}, L = {}; const btn = {};

  function lvl(n) { return LV[(n - 1) % LV.length]; }
  function startLevel(n, restore) {
    const d = lvl(n); S.level = n; S.data = d; S.letters = C.shuffle(d.l.split('')); S.found = new Set(); S.revealed = new Set(); S.bonus = new Set(); S.path = []; S.over = null; S.screen = 'play'; S.msg = null;
    if (restore && C.save.cur && C.save.cur.n === n) { const r = C.save.cur; S.found = new Set(r.f); S.revealed = new Set(r.r); S.bonus = new Set(r.b); if (r.l) S.letters = r.l; }
    S.cells = new Map(); d.w.forEach(([w, x, y, dir]) => { for (let i = 0; i < w.length; i++) { const X = x + (dir ? 0 : i), Y = y + (dir ? i : 0); const k = X + ',' + Y; if (!S.cells.has(k)) S.cells.set(k, { x: X, y: Y, ch: w[i], pop: 1, words: [] }); S.cells.get(k).words.push(w); } });
    S.gw = Math.max(...[...S.cells.values()].map((c) => c.x)) + 1; S.gh = Math.max(...[...S.cells.values()].map((c) => c.y)) + 1;
    S.tut = n === 1 && !S.found.size ? 1 : 0; S.chapterBanner = (n - 1) % 20 === 0 ? 2.4 : 0; layoutPlay(); C.msg('level_started', { level: String(n) }); saveCur();
  }
  function saveCur() { C.save.cur = { n: S.level, f: [...S.found], r: [...S.revealed], b: [...S.bonus], l: S.letters }; C.persist(); }
  const shown = (c) => c.words.some((w) => S.found.has(w)) || S.revealed.has(c.x + ',' + c.y);
  function submit(word) {
    if (word.length < 2) return; const d = S.data; const target = d.w.find((p) => p[0] === word);
    if (target) { if (S.found.has(word)) return flash(C.t('already'), '#fff2b0', 'thud'); S.found.add(word); const [, x, y, dir] = target; for (let i = 0; i < word.length; i++) { const c = S.cells.get((x + (dir ? 0 : i)) + ',' + (y + (dir ? i : 0))); c.pop = 0; C.tween(c, { pop: 1 }, 0.4, C.ease.outBack, i * 0.06); } C.audio.play('chime', 0.8, 1 + Math.min(word.length, 7) * 0.03); C.after(0.1, () => C.audio.play('sparkle', 0.5)); if (S.tut === 1) S.tut = 2; else if (S.tut === 2) S.tut = 0; saveCur(); if (d.w.every((p) => S.found.has(p[0]))) C.after(0.8, win); return; }
    if (d.b.includes(word)) { if (S.bonus.has(word)) return flash(C.t('already'), '#fff2b0', 'thud'); S.bonus.add(word); C.save.coins = (C.save.coins || 0) + 1; flash(C.t('bonus'), '#b8ffcf', 'coin'); saveCur(); return; }
    flash(C.t('notWord'), '#ffd0d0', 'error'); S.shakeWord = 0.35;
  }
  function flash(t, col, snd) { S.msg = { t, col, k: 1.4 }; if (snd) C.audio.play(snd, 0.6); }
  function win() { S.over = 'win'; const gain = 10; C.save.coins = (C.save.coins || 0) + gain; C.save.level = Math.max(C.save.level || 1, S.level + 1); C.save.cur = null; C.persist(); C.audio.play('win', 0.9); C.msg('level_completed', { level: String(S.level) }); S.gain = gain; for (let i = 0; i < 5; i++) C.after(i * 0.18, () => C.burst(C.W * (0.2 + Math.random() * 0.6), C.H * 0.3, 22, ['#ffd166', '#ffffff', '#7cc4ec', '#ff8fab'], { shape: 'rect', speed: 360 })); }
  function hint() {
    if (S.over) return; if ((C.save.coins || 0) < HINT) { flash(C.t('needCoins'), '#fff2b0', 'thud'); return; }
    const cells = [...S.cells.values()].filter((c) => !shown(c)); if (!cells.length) return; const c = cells.sort((a, b) => a.words[0].length - b.words[0].length)[0]; S.revealed.add(c.x + ',' + c.y); c.pop = 0; C.tween(c, { pop: 1 }, 0.5, C.ease.outBack); C.save.coins -= HINT; C.audio.play('sparkle', 0.7);
    // a word whose letters are all revealed counts as found
    for (const [w, x, y, dir] of S.data.w) if (!S.found.has(w)) { let all = true; for (let i = 0; i < w.length; i++) if (!shown(S.cells.get((x + (dir ? 0 : i)) + ',' + (y + (dir ? i : 0))))) all = false; if (all) S.found.add(w); }
    saveCur(); if (S.data.w.every((p) => S.found.has(p[0]))) C.after(0.8, win);
  }
  async function coinsAd() { const ok = await C.ads.rewarded('coins'); if (ok) { C.save.coins = (C.save.coins || 0) + 25; C.persist(); C.audio.play('coins'); C.floatText(C.t('reward', { n: 25 }), btn.coins.x + btn.coins.w / 2, btn.coins.y + btn.coins.h * 2, '#ffe08a', 26); } }

  // ---------- layout ----------
  function layout(W, H) {
    if (!btn.sound) return; const m = Math.min(W, H); L.hh = C.clamp(m * 0.12, 50, 80); const bh = L.hh * 0.66, top = (L.hh - bh) / 2;
    Object.assign(btn.sound, { x: W - bh - top, y: top, w: bh, h: bh }); Object.assign(btn.pause, { x: top, y: top, w: bh, h: bh }); Object.assign(btn.coins, { x: W - bh * 1.2 - top * 2 - bh * 2.4, y: top, w: bh * 2.4, h: bh });
    const pw = C.clamp(m * 0.8, 260, 400), ph = C.clamp(m * 0.66, 250, 360); L.panel = { x: W / 2 - pw / 2, y: H / 2 - ph / 2, w: pw, h: ph }; const bw = pw * 0.78, bhh = C.clamp(ph * 0.15, 44, 60); ['p1', 'p2', 'p3'].forEach((k, i) => Object.assign(btn[k], { x: W / 2 - bw / 2, y: L.panel.y + ph - (3 - i) * bhh * 1.2 - ph * 0.04, w: bw, h: bhh }));
    const pbw = C.clamp(m * 0.5, 180, 300), pbh = C.clamp(m * 0.11, 48, 68); Object.assign(btn.play, { x: W / 2 - pbw / 2, y: H * 0.7, w: pbw, h: pbh }); layoutPlay();
  }
  function layoutPlay() {
    if (!S.cells || !C.W) return; const W = C.W, H = C.H, m = Math.min(W, H); L.land = W / H > 1.2;
    if (L.land) { L.wr = Math.min(H * 0.32, W * 0.18); L.wx = W * 0.75; L.wy = L.hh + (H - L.hh) * 0.58; L.grid = { x: W * 0.04, y: L.hh + H * 0.04, w: W * 0.5, h: H - L.hh - H * 0.08 }; }
    else { L.wr = Math.min(W * 0.3, H * 0.17); L.wx = W / 2; L.wy = H - L.wr - H * 0.05; L.grid = { x: W * 0.05, y: L.hh + H * 0.03, w: W * 0.9, h: L.wy - L.wr - L.hh - H * 0.13 }; }
    const g = L.grid; L.cs = Math.min(g.w / S.gw, g.h / S.gh, m * 0.15); L.gx = g.x + (g.w - L.cs * S.gw) / 2; L.gy = g.y + (g.h - L.cs * S.gh) / 2;
    const bs = C.clamp(L.wr * 0.42, 40, 64); Object.assign(btn.shuffle, { x: L.wx - L.wr - bs * 1.05, y: L.wy + L.wr - bs, w: bs, h: bs }); Object.assign(btn.hint, { x: L.wx + L.wr + bs * 0.05, y: L.wy + L.wr - bs, w: bs, h: bs });
    L.wordY = L.land ? L.wy - L.wr - L.wr * 0.42 : L.wy - L.wr - L.wr * 0.4;
  }
  function letterPos(i) { const n = S.letters.length; const a = -Math.PI / 2 + (i / n) * Math.PI * 2; const r = L.wr * (n > 5 ? 0.66 : 0.6); return { x: L.wx + Math.cos(a) * r, y: L.wy + Math.sin(a) * r, r: L.wr * (n > 6 ? 0.21 : 0.25) }; }

  function setButtons() {
    const play = S.screen === 'play', pan = !!S.over || S.pausedMenu; ['pause', 'shuffle', 'hint'].forEach((k) => (btn[k].visible = play && !pan)); btn.coins.visible = true; btn.coins.label = String(C.save.coins || 0); btn.coins.icon = 'coin';
    btn.play.visible = S.screen === 'menu'; btn.play.label = C.save.level > 1 ? C.t('level', { n: C.save.level }) : C.t('play');
    ['p1', 'p2', 'p3'].forEach((k) => (btn[k].visible = false));
    if (S.pausedMenu) { set('p1', C.t('resume'), 'play', '#3fa37a', () => (S.pausedMenu = false)); if (C.ads.rewardedSupported) set('p2', C.t('coinsAd'), 'video', '#8e5bd6', () => { S.pausedMenu = false; coinsAd(); }); set('p3', C.t('home'), 'home', '#4e8fd6', () => { S.pausedMenu = false; S.screen = 'menu'; C.ads.interstitial('menu'); }); }
    else if (S.over === 'win') { set('p2', C.t('next'), 'next', '#3fa37a', () => C.ads.interstitial('level_complete').then(() => startLevel(S.level + 1))); set('p3', C.t('home'), 'home', '#4e8fd6', () => { S.screen = 'menu'; S.over = null; C.ads.interstitial('menu'); }); }
    btn.sound.icon = C.audio.userMuted ? 'mute' : 'sound';
  }
  function set(k, label, icon, color, fn) { Object.assign(btn[k], { label, icon, color, visible: true, onClick: fn }); }

  // ---------- input ----------
  function letterAt(x, y) { for (let i = 0; i < S.letters.length; i++) { const p = letterPos(i); if (Math.hypot(x - p.x, y - p.y) < p.r * 1.15) return i; } return -1; }
  const G = {
    init() {
      ctx = C.ctx; C.font = F;
      ['sound', 'pause', 'coins', 'shuffle', 'hint', 'play', 'p1', 'p2', 'p3'].forEach((k) => { btn[k] = C.button({ label: '', _k: k, round: ['sound', 'pause', 'shuffle', 'hint'].includes(k) }); C.buttons.push(btn[k]); });
      Object.assign(btn.sound, { color: 'rgba(255,255,255,0.9)', textColor: '#2b4a6b', onClick: () => C.audio.toggle() }); Object.assign(btn.pause, { icon: 'pause', color: 'rgba(255,255,255,0.9)', textColor: '#2b4a6b', onClick: () => (S.pausedMenu = true) });
      Object.assign(btn.coins, { color: '#2b4a6b', onClick: () => { if (C.ads.rewardedSupported && S.screen === 'play' && !S.over) coinsAd(); } });
      Object.assign(btn.shuffle, { icon: 'shuffle', color: '#ffffff', textColor: '#2b4a6b', onClick: () => { const cur = S.letters.slice(); for (let t = 0; t < 5; t++) { C.shuffle(S.letters); if (S.letters.join('') !== cur.join('')) break; } S.spin = 1; C.tween(S, { spin: 0 }, 0.4, C.ease.outCubic); C.audio.play('whoosh', 0.5); saveCur(); } });
      Object.assign(btn.hint, { icon: 'bulb', color: '#ffc23d', onClick: hint });
      Object.assign(btn.play, { icon: 'play', color: '#3fa37a', onClick: () => startLevel(C.save.level || 1, true) });
      if (C.save.coins == null) C.save.coins = 50; S = { screen: 'menu' }; window.__G = { S, L, btn, startLevel, submit, letterPos };
      window.addEventListener('keydown', (e) => { if (S.screen !== 'play' || S.over || S.pausedMenu) return; const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)) { const i = S.letters.findIndex((ch, j) => ch === k && !S.path.includes(j)); if (i >= 0) { S.path.push(i); C.audio.play('tap', 0.5, 1 + S.path.length * 0.05); } } else if (e.key === 'Backspace') S.path.pop(); else if (e.key === 'Enter') { submit(S.path.map((j) => S.letters[j]).join('')); S.path = []; } });
    },
    layout,
    onDown(x, y) { if (S.screen !== 'play' || S.over || S.pausedMenu) return; const i = letterAt(x, y); if (i < 0) return; S.path = [i]; S.drag = true; S.px = x; S.py = y; C.audio.play('tap', 0.5, 1.05); },
    onMove(x, y) { if (!S.drag) return; S.px = x; S.py = y; const i = letterAt(x, y); if (i < 0) return; if (S.path.length >= 2 && S.path[S.path.length - 2] === i) { S.path.pop(); return; } if (!S.path.includes(i)) { S.path.push(i); C.audio.play('tap', 0.5, 1 + S.path.length * 0.05); } },
    onUp() { if (!S.drag) return; S.drag = false; submit(S.path.map((j) => S.letters[j]).join('')); S.path = []; },
    update(dt) { if (S.msg) { S.msg.k -= dt; if (S.msg.k <= 0) S.msg = null; } if (S.shakeWord > 0) S.shakeWord -= dt; if (S.chapterBanner > 0) S.chapterBanner -= dt; },
    draw,
  };

  // ---------- drawing ----------
  function bg(W, H, n) {
    const th = THEMES[Math.floor((n - 1) / 20) % THEMES.length]; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th[0]); g.addColorStop(1, th[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const t = C.time; // layered hills and wind streaks
    [[th[2], 0.78, 0.05, 0.004], [th[3], 0.86, 0.04, 0.006]].forEach(([col, base, amp, f], j) => { ctx.fillStyle = col; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, H * base + Math.sin(x * f + j * 2) * H * amp); ctx.lineTo(W, H); ctx.fill(); ctx.globalAlpha = 1; });
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineCap = 'round'; ctx.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const y = H * (0.12 + i * 0.13), len = W * 0.18, x = ((t * (40 + i * 9) + i * 213) % (W + len * 2)) - len; ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + len * 0.3, y - 8, x + len * 0.6, y + 8, x + len, y); ctx.stroke(); }
  }
  function drawGrid() {
    const cs = L.cs; for (const c of S.cells.values()) { const x = L.gx + c.x * cs, y = L.gy + c.y * cs; const show = shown(c); ctx.fillStyle = 'rgba(0,0,0,0.12)'; C.rr(x + cs * 0.05, y + cs * 0.09, cs * 0.9, cs * 0.9, cs * 0.18); ctx.fill(); ctx.fillStyle = show ? '#ffffff' : 'rgba(255,255,255,0.45)'; C.rr(x + cs * 0.05, y + cs * 0.05, cs * 0.9, cs * 0.9, cs * 0.18); ctx.fill();
      if (show) { const k = c.pop; ctx.save(); ctx.translate(x + cs / 2, y + cs / 2); ctx.scale(k, k); C.text(c.ch, 0, cs * 0.03, cs * 0.6, '#2b4a6b', 'center', F, false, '', '800'); ctx.restore(); } }
  }
  function drawWheel(W, H) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(L.wx, L.wy, L.wr, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(43,74,107,0.15)'; ctx.lineWidth = 3; ctx.stroke();
    // connecting line
    if (S.path.length) { ctx.strokeStyle = '#ff8a5b'; ctx.lineWidth = L.wr * 0.07; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); S.path.forEach((i, j) => { const p = letterPos(i); j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); if (S.drag) ctx.lineTo(S.px, S.py); ctx.stroke(); }
    S.letters.forEach((ch, i) => { const p = letterPos(i); const on = S.path.includes(i); const sp = (S.spin || 0); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sp * Math.PI * 2); ctx.fillStyle = on ? '#ff8a5b' : 'rgba(255,255,255,0)'; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill(); C.text(ch, 0, p.r * 0.05, p.r * 1.25, on ? '#fff' : '#2b4a6b', 'center', F, false, '', '800'); ctx.restore(); });
    // current word chip
    const word = S.path.map((j) => S.letters[j]).join(''); if (word) { const fs = L.wr * 0.24; ctx.font = `800 ${fs}px "${F}"`; const tw = ctx.measureText(word).width + fs * 1.2; const sx = S.shakeWord > 0 ? Math.sin(S.shakeWord * 50) * 6 : 0; ctx.fillStyle = '#ff8a5b'; C.rr(L.wx - tw / 2 + sx, L.wordY - fs * 0.75, tw, fs * 1.5, fs * 0.6); ctx.fill(); C.text(word, L.wx + sx, L.wordY, fs, '#fff', 'center', F, false, '', '800'); }
    else if (S.msg) { const fs = L.wr * 0.18; const a = Math.min(1, S.msg.k * 2); ctx.globalAlpha = a; ctx.font = `800 ${fs}px "${F}"`; const tw = ctx.measureText(S.msg.t).width + fs * 1.4; ctx.fillStyle = 'rgba(43,74,107,0.85)'; C.rr(L.wx - tw / 2, L.wordY - fs * 0.85, tw, fs * 1.7, fs * 0.8); ctx.fill(); C.text(S.msg.t, L.wx, L.wordY, fs, S.msg.col, 'center', F, false, '', '800'); ctx.globalAlpha = 1; }
    // hint price
    const hb = btn.hint; if (hb.visible) { const r = hb.w * 0.22; ctx.fillStyle = '#2b4a6b'; C.rr(hb.x + hb.w * 0.1, hb.y + hb.h * 0.82, hb.w * 0.8, r * 1.6, r * 0.8); ctx.fill(); C.text(String(HINT), hb.x + hb.w / 2, hb.y + hb.h * 0.82 + r * 0.8, r * 1.2, '#ffe08a', 'center', F, false, '', '800'); }
    if (S.bonus.size) C.text(C.t('bonusFound', { n: S.bonus.size }), L.wx, L.wy + L.wr + Math.min(H * 0.025, 18), Math.min(L.wr * 0.12, 18), 'rgba(43,74,107,0.75)', 'center', F, false, '', '800');
  }
  function drawTut() {
    if (!S.tut) return; const msg = S.tut === 1 ? C.t('tut') : C.t('tut2'); const fs = C.fitText(msg, (L.land ? L.grid.w : C.W) * 0.9, Math.min(C.W, C.H) * 0.042, F); const y = L.land ? C.H - fs * 1.5 : L.wordY - L.wr * 0.42, tx = L.land ? L.grid.x + L.grid.w / 2 : L.wx; ctx.fillStyle = 'rgba(43,74,107,0.85)'; ctx.font = `800 ${fs}px "${F}"`; const tw = ctx.measureText(msg).width + fs * 1.4; C.rr(tx - tw / 2, y - fs, tw, fs * 2, fs); ctx.fill(); C.text(msg, tx, y, fs, '#fff', 'center', F, false, '', '800');
    if (S.tut === 1 && !S.drag) { const w = S.data.w.map((p) => p[0]).filter((q) => !S.found.has(q)).sort((a, b) => a.length - b.length)[0]; const idx = []; for (const ch of w) idx.push(S.letters.findIndex((c, j) => c === ch && !idx.includes(j))); const k = (C.time % (idx.length * 0.6 + 0.8)) / 0.6; const seg = Math.min(Math.floor(k), idx.length - 1); const f = Math.min(1, k - seg); const a = letterPos(idx[seg]), b = letterPos(idx[Math.min(seg + 1, idx.length - 1)]); const hx = C.lerp(a.x, b.x, f), hy = C.lerp(a.y, b.y, f); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.strokeStyle = '#2b4a6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx + 6, hy + 10, L.wr * 0.11, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  function panel(title) { const p = L.panel; ctx.fillStyle = 'rgba(15,30,50,0.5)'; ctx.fillRect(0, 0, C.W, C.H); ctx.fillStyle = 'rgba(0,0,0,0.25)'; C.rr(p.x, p.y + 8, p.w, p.h, 24); ctx.fill(); ctx.fillStyle = '#ffffff'; C.rr(p.x, p.y, p.w, p.h, 24); ctx.fill(); ctx.fillStyle = '#4aa3df'; C.rr(p.x, p.y, p.w, p.h * 0.2, 24); ctx.fill(); ctx.fillRect(p.x, p.y + p.h * 0.1, p.w, p.h * 0.1); C.text(title, p.x + p.w / 2, p.y + p.h * 0.1, C.fitText(title, p.w * 0.86, p.h * 0.09, F), '#fff', 'center', F, true, 'rgba(0,0,0,0.25)', '800'); }
  function drawMenu(W, H) {
    const m = Math.min(W, H), t = C.time; const title = C.t('title'); const fs = C.fitText(title, W * 0.8, m * 0.16, F);
    ctx.save(); ctx.translate(W / 2, H * 0.24); for (let i = 0; i < title.length; i++) { const ch = title[i]; ctx.font = `800 ${fs}px "${F}"`; const tw = ctx.measureText(title).width; const x = -tw / 2 + ctx.measureText(title.slice(0, i)).width + ctx.measureText(ch).width / 2; C.text(ch, x, Math.sin(t * 2.4 - i * 0.5) * fs * 0.06, fs, '#ffffff', 'center', F, true, 'rgba(43,74,107,0.5)', '800'); } ctx.restore();
    // sample wheel
    const r = m * 0.16, cx = W / 2, cy = H * 0.47; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); 'WIND'.split('').forEach((ch, i) => { const a = -Math.PI / 2 + i * Math.PI / 2 + t * 0.3; C.text(ch, cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.32, '#2b4a6b', 'center', F, false, '', '800'); });
    const done = (C.save.level || 1) - 1; if (done > 0) C.text(C.t('level', { n: C.save.level }) + ' · ' + C.t('c' + Math.floor((C.save.level - 1) / 20) % 10), W / 2, H * 0.63, m * 0.04, '#2b4a6b', 'center', F, false, '', '800');
  }
  function draw() {
    const W = C.W, H = C.H; setButtons(); bg(W, H, S.screen === 'play' ? S.level : C.save.level || 1);
    if (S.screen === 'menu') drawMenu(W, H);
    else { C.text(C.t('level', { n: S.level }), W / 2, L.hh * 0.5, L.hh * 0.36, '#ffffff', 'center', F, true, 'rgba(43,74,107,0.45)', '800'); drawGrid(); drawWheel(W, H); drawTut();
      if (S.chapterBanner > 0) { const a = Math.min(1, S.chapterBanner * 2, (2.4 - S.chapterBanner) * 4); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(43,74,107,0.75)'; ctx.fillRect(0, H * 0.38, W, H * 0.12); C.text(C.t('c' + Math.floor((S.level - 1) / 20) % 10), W / 2, H * 0.44, Math.min(W, H) * 0.06, '#fff', 'center', F, false, '', '800'); ctx.globalAlpha = 1; } }
    C.drawParticles(); C.drawFloats(F);
    for (const b of C.buttons) if (!['p1', 'p2', 'p3'].includes(b._k)) C.drawButton(b, { font: F });
    if (S.pausedMenu) panel(C.t('paused'));
    else if (S.over === 'win') { panel(C.t('win')); const p = L.panel; C.icon('coin', p.x + p.w / 2 - p.h * 0.1, p.y + p.h * 0.36, p.h * 0.13, '#ffc23d'); C.text('+' + S.gain, p.x + p.w / 2 + p.h * 0.06, p.y + p.h * 0.36, p.h * 0.1, '#2b4a6b', 'center', F, false, '', '800'); if (S.bonus.size) C.text(C.t('bonusFound', { n: S.bonus.size }), p.x + p.w / 2, p.y + p.h * 0.49, p.h * 0.055, '#5a7896', 'center', F, false, '', '800'); }
    ['p1', 'p2', 'p3'].forEach((k) => C.drawButton(btn[k], { font: F }));
  }
  C.start(G, { dict: DICT, saveKey: 'wordwind', font: F, fonts: { [F]: 'font.woff2' }, music: 'music.mp3', musicLoop: 89.302, musicVolume: 0.35,
    sounds: Object.fromEntries(['click', 'tap', 'chime', 'sparkle', 'thud', 'coin', 'coins', 'error', 'win', 'whoosh'].map((s) => [s, 'sfx/' + s + '.mp3'])) });
})();
