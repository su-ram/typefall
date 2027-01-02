// art/ 의 픽셀 그림(PNG)을 공용 엔진 안에 넣는다:  node tools/build-art.js
//   shared/typefall-core.js 의 표시줄 사이를 새로 쓴다.
//   맥 앱이 읽는 macos/pixel-art.json 도 같은 자료로 쓴다.
//   그림 규칙은 art/README.md. 외부 패키지를 쓰지 않는다.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const BEGIN = '  // <pixel-art> node tools/build-art.js 가 쓰는 부분. 직접 고치지 않는다\n', END = '  // </pixel-art>\n';

/** PNG → { width, height, rgba }. 8비트 RGB·RGBA·인덱스 색, 인터레이스 없음만 읽는다 (Aseprite 기본 내보내기) */
function readPng(buf) {
  if (buf.toString('latin1', 1, 4) !== 'PNG') throw new Error('PNG 파일이 아닙니다');
  let pos = 8, head, plte, trns; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('latin1', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') head = data; else if (type === 'PLTE') plte = data; else if (type === 'tRNS') trns = data; else if (type === 'IDAT') idat.push(data);
    pos += len + 12;
  }
  const width = head.readUInt32BE(0), height = head.readUInt32BE(4), color = head[9], ch = { 2: 3, 3: 1, 6: 4 }[color];
  if (head[8] !== 8 || !ch || head[12]) throw new Error('8비트 RGB, RGBA, 인덱스 PNG(인터레이스 없음)로 내보내 주세요');
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = width * ch, px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const o = y * stride + i, a = i >= ch ? px[o - ch] : 0, b = y ? px[o - stride] : 0, c = i >= ch && y ? px[o - stride - ch] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[o] = raw[y * (stride + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
    }
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (color === 3) { const k = px[i]; plte.copy(rgba, i * 4, k * 3, k * 3 + 3); rgba[i * 4 + 3] = trns && k < trns.length ? trns[k] : 255; }
    else { px.copy(rgba, i * 4, i * ch, i * ch + 3); rgba[i * 4 + 3] = ch === 4 ? px[i * ch + 3] : trns && color === 2 && [0, 1, 2].every((k) => trns[k * 2 + 1] === px[i * ch + k]) ? 0 : 255; }
  }
  return { width, height, rgba };
}

function readPalette(file) {
  const colors = fs.readFileSync(file, 'utf8').split(/\s+/).filter(Boolean).map((c) => c.replace('#', '').toUpperCase());
  if (!colors.length || colors.length > 36 || colors.some((c) => !/^[0-9A-F]{6}$/.test(c)) || new Set(colors).size !== colors.length) throw new Error('palette.hex: 서로 다른 여섯 자리 색을 1~36개 적어 주세요');
  return colors;
}

/** 그림 하나 → 프레임마다 글자 size×size 개. '.' = 투명, 0~9a~z = 팔레트 번호 */
function toFrames(png, size, palette) {
  const { width, height, rgba } = png;
  if (height !== size || !width || width % size) throw new Error(`크기가 ${width}×${height} 입니다. 높이 ${size}, 너비는 ${size}의 배수여야 합니다`);
  return Array.from({ length: width / size }, (_, f) => {
    let out = '';
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const o = (y * width + f * size + x) * 4, at = `프레임 ${f + 1}, 왼쪽에서 ${x + 1}, 위에서 ${y + 1}번째 점`;
      if (rgba[o + 3] === 0) { out += '.'; continue; }
      if (rgba[o + 3] !== 255) throw new Error(`${at}: 반투명합니다`);
      const hex = rgba.toString('hex', o, o + 3).toUpperCase(), k = palette.indexOf(hex);
      if (k < 0) throw new Error(`${at}: 팔레트에 없는 색 ${hex}`);
      if (x === 0 || y === 0 || x === size - 1 || y === size - 1) throw new Error(`${at}: 둘레 한 칸은 비워야 합니다`);
      out += k.toString(36);
    }
    return out;
  });
}

const isRange = (r) => Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) && r[0] <= r[1];
function load(artDir = path.join(ROOT, 'art')) {
  const shared = readPalette(path.join(artDir, 'palette.hex'));
  const effects = {};
  for (const id of fs.readdirSync(artDir).sort()) {
    const dir = path.join(artDir, id);
    if (!fs.statSync(dir).isDirectory()) continue;
    const e = JSON.parse(fs.readFileSync(path.join(dir, 'effect.json'), 'utf8'));
    const ok = /^[a-z][a-z0-9]*$/.test(id) && e.ko && e.en && typeof e.enabled === 'boolean' && [e.size, e.frameMs, e.max].every((n) => Number.isInteger(n) && n > 0) && Number.isFinite(e.dot) && e.dot > 0 && (e.rate === undefined || (Number.isFinite(e.rate) && e.rate > 0)) && isRange(e.vy) && isRange(e.drift) && Array.isArray(e.sprites) && e.sprites.length &&
      (!e.weights || (e.weights.length === e.sprites.length && e.weights.every((n) => Number.isInteger(n) && n > 0)));
    if (!ok) throw new Error(`art/${id}/effect.json: 빠졌거나 잘못된 항목이 있습니다`);
    const own = path.join(dir, 'palette.hex'), palette = fs.existsSync(own) ? readPalette(own) : shared;   // 색을 따로 쓰는 효과는 폴더 안에 palette.hex 를 둔다
    const sprites = e.sprites.map((name) => {
      try { return toFrames(readPng(fs.readFileSync(path.join(dir, name))), e.size, palette); } catch (err) { throw new Error(`art/${id}/${name}: ${err.message}`); }
    });
    effects[id] = { ko: e.ko, en: e.en, enabled: e.enabled, size: e.size, dot: e.dot, frameMs: e.frameMs, max: e.max, rate: e.rate || 1, vy: e.vy, drift: e.drift, weights: e.weights || e.sprites.map(() => 1), palette: palette.map((c) => '#' + c), sprites };
  }
  return { effects };
}

/** 엔진 소스의 표시줄 사이를 새 그림 자료로 바꾼 전체 소스 */
function inject(source, art) {
  const a = source.indexOf(BEGIN), b = source.indexOf(END);
  if (a < 0 || b < a) throw new Error('shared/typefall-core.js 에서 <pixel-art> 표시줄을 찾지 못했습니다');
  const lines = Object.entries(art.effects).map(([id, e]) => {
    const { sprites, ...rest } = e;
    return `    ${id}: { ${Object.entries(rest).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')}, sprites: [\n${sprites.map((fr) => `      [${fr.map((s) => `\n        '${s}'`).join(',')}],\n`).join('')}    ] },\n`;
  });
  return source.slice(0, a) + BEGIN + `  const PIXEL = { effects: {\n${lines.join('')}  } };\n` + source.slice(b);
}

/** 맥 앱용 JSON (build.sh 가 앱 안에 넣는다) */
const macJson = (art) => JSON.stringify(art, null, 1) + '\n';

module.exports = { load, inject, macJson, readPng, toFrames };

if (require.main === module) {
  try {
    const core = path.join(ROOT, 'shared/typefall-core.js'), art = load();
    const out = inject(fs.readFileSync(core, 'utf8').replace(/\r\n/g, '\n'), art);
    fs.writeFileSync(core, out);
    fs.writeFileSync(path.join(ROOT, 'macos/pixel-art.json'), macJson(art));
    for (const [id, e] of Object.entries(art.effects)) console.log(`${id} (${e.ko}): 그림 ${e.sprites.length}개, 프레임 ${e.sprites.flat().length}장${e.enabled ? '' : ', 메뉴에 숨김'}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
