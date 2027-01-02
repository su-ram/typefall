// uiohook-napi 키코드 기준: 효과를 내지 않는 보조 키. 그 밖의 키는 어떤 키인지 보지 않고 "한 번 쳤다"로만 센다.
const { UiohookKey: K } = require('uiohook-napi');

const ignore = new Set([K.Shift, K.ShiftRight, K.Ctrl, K.CtrlRight, K.Alt, K.AltRight, K.Meta, K.MetaRight, K.CapsLock, K.Tab, K.Escape]);

module.exports = { ignore };
