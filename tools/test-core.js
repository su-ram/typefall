const fs = require('fs'), path = require('path');
const T = require('../shared/typefall-core.js');
let fails = 0;
const check = (n, got, want) => { const ok = typeof want === 'function' ? want(got) : got === want; if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, '→', got); };

// 가짜 캔버스(그리기 호출만 흡수)
const ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
const createCanvas = (w, h) => ({ width: w, height: h, getContext: () => ctx });

// 시뮬레이션
const sim = (mode, extra = {}) => {
  const tf = new T.Typefall({ W: 1200, H: 800, dpr: 2, createCanvas });
  tf.setOptions({ mode, ...extra });
  let t = 0, peak = 0;
  for (let i = 0; i < 60 * 8; i++) { // 8초: 초당 10타
    t += 1000 / 60; if (i % 6 === 0) tf.hit(t);
    tf.update(1 / 60, t); tf.draw(ctx);
    peak = Math.max(peak, tf.snow.count + tf.starsF.count + Object.values(tf.nature).reduce((n, f) => n + f.count, 0));
  }
  const bad = [...tf.snow.flakes, ...tf.starsF.flakes].some((p) => !isFinite(p.x) || !isFinite(p.y));
  for (let i = 0; i < 60 * 40; i++) { t += 1000 / 60; tf.update(1 / 60, t); tf.draw(ctx); } // 40초 방치
  return { tf, peak, bad };
};
{ const r = sim('snow'); check('눈 최대 개수(≤70)', r.peak, (v) => v > 0 && v <= 70); check('눈 NaN 없음', r.bad, false); check('방치 후 active=false', r.tf.active, false); }
{ const r = sim('stars'); check('별가루 최대(별50+가루160 이하)', r.peak, (v) => v > 0 && v <= 210); check('별 NaN 없음', r.bad, false); check('방치 후 active=false', r.tf.active, false); }
{ const r = sim('stars', { density: 'l' }); check('많이 단계 최대(≤235)', r.peak, (v) => v <= 235); }
{ const r = sim('stars', { density: 's' }); check('조금 단계가 훨씬 적음(≤88)', r.peak, (v) => v <= 88); }
check('파티클 양은 3단계(s/m/l)', Object.keys(T.DENSITY).join(), 's,m,l');
{ const tf = new T.Typefall({ W: 800, H: 600, dpr: 1, createCanvas }); tf.setOptions({ tint: 'mint' }); check('색상 변경 후 스프라이트 재생성', tf.spr.stars.length, 8); }
check('노랑 색상 존재', T.TINTS.yellow, '#FFE08A');
{ const tf = new T.Typefall({ W: 800, H: 600, dpr: 1, createCanvas }); tf.setOptions({ tint: 'yellow' }); check('노랑 스프라이트 생성', tf.spr.stars.length, 8); }
check('레인보우 = 파스텔 6색 배열', Array.isArray(T.TINTS.rainbow) && T.TINTS.rainbow.length, 6);
{ const tf = new T.Typefall({ W: 800, H: 600, dpr: 1, createCanvas }); tf.setOptions({ tint: 'rainbow', mode: 'stars' });
  check('레인보우 별 스프라이트(6색×8모양)', tf.spr.stars.length, 48); check('레인보우 눈 스프라이트(6색)', tf.spr.dots.length, 6);
  let t = 0; for (let i = 0; i < 600; i++) { t += 16; if (i % 6 === 0) tf.hit(t); tf.update(0.016, t); tf.draw(ctx); }
  check('레인보우 시뮬레이션 정상', tf.starsF.count > 0, true); }
{ const tf = new T.Typefall({ W: 800, H: 600, dpr: 1, createCanvas }); tf.setOptions({ tint: 'mint' });
  check('단색은 눈 스프라이트 1개', tf.spr.dots.length, 1); }
{ const used = []; const cc = (w, h) => ({ width: w, height: h, getContext: () => new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { if (k === 'fillStyle') used.push(v); return true; } }) });
  const tf = new T.Typefall({ W: 800, H: 600, dpr: 1, createCanvas: cc }), n = (tint) => { used.length = 0; tf.setOptions({ tint }); return tf.images().paws.length + ':' + used.includes('#8D6E63') + ':' + used.includes('#FFB3D1'); };
  check('고양이 발자국: 고른 색을 따라감 (핑크·레인보우·기본)', [n('pink'), n('rainbow'), n('default')].join(' '), '1:false:true 6:false:true 4:true:false'); }
// 이모티콘 효과: 고른 이모티콘이 스프라이트로 만들어져 떨어진다
check('이모티콘 효과 목록에 노출', T.enabledEffects().some((e) => e.id === 'emoji'), true);
check('firstEmoji: 첫 글자 덩어리만', [T.firstEmoji('🐱🐶'), T.firstEmoji('  🌸 x'), T.firstEmoji('👨‍👩‍👧')].join(), Intl.Segmenter ? '🐱,🌸,👨‍👩‍👧' : '🐱,🌸,👨');
check('firstEmoji: 빈 값은 기본값', [T.firstEmoji(''), T.firstEmoji(null)].join(), T.DEFAULT_EMOJI + ',' + T.DEFAULT_EMOJI);
{ const drawn = []; const cc = (w, h) => ({ width: w, height: h, getContext: () => new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'fillText' ? (s) => drawn.push(s) : () => {}), set: () => true }) });
  const tf = new T.Typefall({ W: 800, H: 600, dpr: 1, createCanvas: cc });
  tf.setOptions({ mode: 'emoji', emoji: '🦄' }); check('고른 이모티콘으로 스프라이트 생성', drawn.includes('🦄') && tf.spr.custom.length === 1, true);
  tf.setOptions({ emoji: '🍕' }); check('이모티콘 변경 시 스프라이트 재생성', drawn.includes('🍕'), true);
  let t = 0, peak = 0; for (let i = 0; i < 600; i++) { t += 16; if (i % 6 === 0) tf.hit(t); tf.update(0.016, t); tf.draw(ctx); peak = Math.max(peak, tf.nature.emoji.count); }
  check('이모티콘 입자가 내림(≤40)', peak, (v) => v > 0 && v <= 40);
  for (let i = 0; i < 2400; i++) { t += 16; tf.update(0.016, t); } check('방치 후 active=false', tf.active, false); }
check('예전 id 변환(midhigh→m, high→l, low→s, xs→s, xl→l)', ['midhigh', 'high', 'low', 'xs', 'xl'].map(T.normDensity).join(), 'm,l,s,s,l');
check('알 수 없는 값은 기본(m)', T.normDensity('???'), 'm');
check('보통 배율 = 0.245(이전 0.35에서 30% 감소)', T.DENSITY.m, 0.245);
check('조금/많이도 30% 감소(0.147/0.392)', [T.DENSITY.s, T.DENSITY.l].join(), '0.147,0.392');
// 나머지 효과
for (const m of T.NATURE_KINDS) {
  const r = sim(m); check(`${m} 개수(0<n≤140)`, r.peak, (v) => v > 0 && v <= 140); check(`${m} NaN 없음`, r.bad, false); check(`${m} 방치 후 active=false`, r.tf.active, false);
}
check('지운 효과가 남아 있지 않음', ['leaves', 'cherry', 'sports', 'fastfood', 'ribbon', 'pretzel', 'strawberry', 'carrot', 'mandarin', 'tomato', 'billiard'].filter((k) => T.EFFECTS.some((e) => e.id === k) || k in T.FALL || T.NATURE_KINDS.includes(k)).join(), '');
// 효과 메타데이터(내부용): 모든 효과가 정의돼 있고 enabled 만 목록에 나온다
{ const ids = T.EFFECTS.map((e) => e.id), known = ['snow', 'stars', ...T.NATURE_KINDS];
  check('메타데이터에 모든 효과가 있음', known.every((k) => ids.includes(k)) && ids.every((k) => known.includes(k)), true);
  check('enabledEffects 는 enabled 만', T.enabledEffects().every((e) => e.enabled) && T.enabledEffects().length === T.EFFECTS.filter((e) => e.enabled).length, true);
  check('모든 효과에 ko/en 이름', T.EFFECTS.every((e) => e.ko && e.en), true); }
// 픽셀 효과: art/ 의 그림과 엔진 안의 자료가 같아야 하고, 점이 뭉개지지 않게 그려야 한다
{ const A = require('./build-art.js'), src = fs.readFileSync(path.join(__dirname, '../shared/typefall-core.js'), 'utf8').replace(/\r\n/g, '\n');
  check('엔진의 픽셀 그림이 art/ 와 같음 (다르면 node tools/build-art.js)', A.inject(src, A.load()) === src, true);
  check('맥의 픽셀 그림이 art/ 와 같음', fs.readFileSync(path.join(__dirname, '../macos/pixel-art.json'), 'utf8').replace(/\r\n/g, '\n') === A.macJson(A.load()), true);
  for (const id of Object.keys(T.PIXEL.effects)) for (const dpr of [1, 1.25, 1.5, 2]) {
    const e = T.PIXEL.effects[id], calls = []; let smooth = true, xf = null;
    const c = new Proxy({}, { get: (t, k) => (k === 'drawImage' ? (...a) => calls.push([...a.slice(1), smooth, xf]) : k === 'setTransform' ? (...a) => { xf = a.join(); } : () => {}), set: (t, k, v) => { if (k === 'imageSmoothingEnabled') smooth = v; return true; } });
    const tf = new T.Typefall({ W: 800, H: 600, dpr, createCanvas }); tf.setOptions({ mode: id });
    let t = 0; for (let i = 0; i < 600; i++) { t += 16; if (i % 6 === 0) tf.hit(t); tf.update(0.016, t); tf.draw(c); }
    const ok = calls.length > 0 && calls.every(([sx, sy, sw, sh, x, y, w, h, s, m]) => sx % sw === 0 && sy === 0 && sw === sh && sw % e.size === 0 && sw >= w && sw - w < e.size && Number.isInteger(x) && Number.isInteger(y) && w === h && Math.abs(w - e.size * e.dot * dpr) <= 0.5 && s === (w !== sw) && m === '1,0,0,1,0,0');
    check(`${id} 배율 ${dpr}: 정한 크기·정수 위치·정수배면 부드럽게 하기 끔`, ok, true);
  } }
// 생기는 양: 그림이 큰 픽셀 꽃밭은 다른 효과의 60%만 내린다
{ const spawned = (id) => { const f = new T.Falling(id); f.step(1, 20, 800, 600, 1, [{}], []); return f.count; };
  check('픽셀 꽃밭은 다른 효과의 60%만 생김', `${spawned('garden')}/${spawned('paws')}`, '12/20');
  check('픽셀 꽃밭 동시 개수 기준 (60의 60%)', T.FALL.garden.max, 36); }
// 배포 버전: 맥과 윈도우가 같은 버전이어야 한다
{ const V = require('./version.js'), list = V.read();
  check('모든 파일의 버전이 같음', V.same(list) ? 'ok' : list.map((x) => `${x.file}=${x.version}`).join(' '), 'ok'); }
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
