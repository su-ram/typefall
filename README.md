# ❄️ Typefall

타자를 치면 **화면 전체에 눈, 별가루, 벚꽃 같은 효과가 내리는** 작은 앱입니다.
*Snow, stardust, cherry blossoms and more that fall across your screen while you type.*

- **눈 / 별가루 / 네잎클로버 / 벚꽃 / 비눗방울 / 고양이 발자국 / 지폐** — 위에서 아래로 떨어집니다. 타자가 빠를수록 더 많이 내리고, 멈추면 새로 생기지 않습니다. 별가루는 윤슬처럼 가끔 반짝입니다. (네잎클로버, 벚꽃, 비눗방울, 지폐는 고유 색이라 효과 색상과 무관. 비눗방울은 떠다니다 터집니다)
- **픽셀 꽃밭** — 점으로 그린 꽃과, 잎사귀나 꽃을 우산처럼 쓴 병아리·토끼·곰이 천천히 내려옵니다.
- **이모티콘 효과** — 메뉴에서 이모티콘을 입력하면 그 이모티콘이 화면에 내립니다. 원하는 이모티콘을 입력창에 직접 입력합니다.
- **랜덤** — 켜진 효과 중 하나를 무작위로 뽑습니다. 앱을 켤 때와 메뉴에서 랜덤을 고를 때 새로 뽑습니다.
- **효과 색상** — 기본 + 파스텔 6가지(핑크, 민트, 라벤더, 피치, 노랑, 스카이) + **레인보우**(파스텔 6색을 입자마다 섞어서). 눈, 별가루, 고양이 발자국에 적용됩니다.
- **파티클 양** — 조금 / 보통(기본) / 많이

## 설치

### macOS (Homebrew)
```bash
brew install --cask su-ram/typefall/typefall
open -a Typefall
```
처음 실행하면 **시스템 설정 → 개인정보 보호 및 보안 → 입력 모니터링**에서 Typefall을 켜 주세요.
요구 사항: macOS 13 이상 (Apple Silicon / Intel).

### Windows
어느 앱에서 쳐도 화면 전체에 효과가 나옵니다. 설정은 트레이 아이콘에서 바꿉니다.

- **설치 파일**: [Releases](https://github.com/su-ram/typefall/releases)에서 `Typefall-<버전>-win-x64.exe`를 받아 실행합니다. 설치하지 않고 쓰려면 같은 이름의 `.zip`을 받습니다.
- **winget**: 등록된 버전이 Releases보다 늦을 수 있습니다.

```powershell
winget install --id su-ram.Typefall -e
```

요구 사항: 64비트(x64) Windows.

소스에서 실행하거나 빌드하려면 (`windows/` 폴더의 Electron 앱):

```bash
cd windows
npm install
npm test          # 키 매핑 테스트
npm start         # 실행 (트레이 아이콘에서 설정)
npm run dist      # Windows 설치 파일 (Windows에서)
```

## 개인정보

- 키 **내용**은 읽거나 저장하지 않으며, 네트워크로 아무것도 전송하지 않습니다. 앱은 입력 **횟수**만 셉니다.
- 맥·Windows 데스크톱 앱은 어느 앱에서 입력하든 감지하므로 **비밀번호 입력창에서 친 키도 횟수로는 계산됩니다**(내용은 읽지 않음).
- 맥 앱은 읽기 전용 이벤트 탭(`CGEventTap`, listen-only)을 사용합니다. 코드는 모두 이 저장소에 있습니다.

## 소스에서 빌드 (macOS)

```bash
cd macos
./build.sh          # build/Typefall.app (유니버설)
./package.sh        # dist/Typefall-<버전>.zip + sha256
```

> 릴리스 빌드는 ad-hoc 서명이며 Apple 공증을 받지 않았습니다. 공증 빌드는 추후 제공 예정입니다.

## 배포

1. `node tools/version.js 0.3.1` — 맥과 윈도우의 버전을 한 번에 바꿉니다. 숫자 없이 실행하면 서로 같은지만 확인합니다.
2. `node tools/test-core.js`가 통과하면 커밋하고 `main`에 병합합니다.
3. Actions 탭 → **Release & Homebrew** → **Run workflow**. 맥 앱을 빌드해 Releases와 Homebrew에 올리고, 이어서 윈도우 설치 파일을 빌드해 같은 Releases에 붙입니다.
4. Releases에 윈도우 `.exe`가 붙으면 `./tools/winget.sh` — winget에 같은 버전을 신청하는 PR을 엽니다. 마이크로소프트 심사를 통과하면 반영됩니다. (`gh` 로그인 필요, 내용만 보려면 `DRY_RUN=1`)

## 구조

| 폴더 | 내용 |
|---|---|
| `macos/` | 메뉴바 앱 (Swift, AppKit + Core Animation) |
| `windows/` | Windows(Electron) 데스크톱 앱 — 트레이, 전역 키 감지(uiohook), 화면별 투명 오버레이 |
| `shared/typefall-core.js` | 효과 엔진 (캔버스 2D, 의존성 없음) — Windows 앱이 사용. 맥 앱은 같은 값을 Swift로 구현 |
| `art/` | 픽셀 효과 그림(PNG)과 규칙 — [art/README.md](art/README.md) |
| `tools/` | 아이콘 생성기, 엔진 테스트 (`node tools/test-core.js`), 픽셀 그림 변환기, 효과 미리보기(`preview.html`) |

## 라이선스

[MIT](LICENSE)
