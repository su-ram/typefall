// 버전 맞추기.
//   node tools/version.js          모든 파일의 버전이 같은지 확인 (다르면 실패)
//   node tools/version.js 0.3.1    모든 파일을 0.3.1 로 바꾸고 확인
// 배포 워크플로는 macos/package.sh 의 VER="${1:-버전}" 줄을 읽는다. 그 모양은 바꾸지 않는다.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const VER = '(\\d+\\.\\d+\\.\\d+)';
// [파일, 버전 앞부분, 버전이 나와야 하는 횟수]
const PLACES = [
  ['macos/package.sh', '^VER="\\$\\{1:-', 1],
  ['macos/build.sh', '^VER="\\$\\{1:-', 1],
  ['windows/package.json', '^  "version": "', 1],
  ['windows/package-lock.json', '"name": "typefall-windows",\\r?\\n\\s+"version": "', 2],
  ['chrome/manifest.json', '^  "version": "', 1],
];

/** 찾은 버전 목록 [{ file, version }]. 자리가 모자라거나 많으면 version 은 null */
function read(root = ROOT) {
  return PLACES.flatMap(([file, before, count]) => {
    const found = [...fs.readFileSync(path.join(root, file), 'utf8').matchAll(new RegExp(before + VER, 'gm'))].map((m) => m[1]);
    return found.length === count ? found.map((version) => ({ file, version })) : [{ file, version: null }];
  });
}
const same = (list) => list.every((x) => x.version && x.version === list[0].version);

function write(version, root = ROOT) {
  const missing = read(root).filter((x) => !x.version);
  if (missing.length) throw new Error(`버전 줄을 찾지 못했습니다: ${missing.map((x) => x.file).join(', ')}`);   // 일부만 바뀌는 일이 없게 먼저 확인
  for (const [file, before] of PLACES) {
    const p = path.join(root, file);
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(new RegExp(`(${before})${VER}`, 'gm'), (_, head) => head + version));
  }
}

module.exports = { read, same, write };

if (require.main === module) {
  const next = process.argv[2];
  try {
    if (next !== undefined) {
      if (!new RegExp(`^${VER}$`).test(next)) throw new Error(`버전은 0.3.1 같은 모양이어야 합니다: ${next}`);
      write(next);
    }
    const list = read();
    for (const { file, version } of list) console.log((version || '못 찾음').padEnd(8), file);
    if (!same(list)) throw new Error('버전이 서로 다릅니다. node tools/version.js <버전> 으로 맞추세요.');
  } catch (e) { console.error(e.message); process.exit(1); }
}
