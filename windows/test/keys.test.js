// 키 매핑 테스트: node test/keys.test.js   (npm test)
const { ignore } = require('../src/keys.js');
const { UiohookKey: K } = require('uiohook-napi');
let fails = 0;
const check = (n, got, want) => { const ok = got === want; if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', n, '→', got); };

// 정의되지 않은 키(undefined)가 있으면 보조 키가 걸러지지 않고 조용히 효과를 낸다
check('무시 키 모두 정의됨', ignore.size === 11 && [...ignore].every((c) => Number.isInteger(c)), true);
check('Shift 는 무시', ignore.has(K.Shift), true);
check('글자·스페이스·엔터는 효과를 냄', [K.A, K.Z, K.Space, K.Enter].some((c) => ignore.has(c)), false);

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
