#!/bin/bash
# winget 에 새 버전 신청:  ./tools/winget.sh [버전]      (확인만: DRY_RUN=1 ./tools/winget.sh)
#   배포가 끝난 뒤(Releases 에 윈도우 exe 가 붙은 뒤) 실행한다. 맥에서도 된다.
#   exe 를 받아 sha256 을 재고, 매니페스트 세 개를 만들어 microsoft/winget-pkgs 에 PR 을 연다.
#   필요한 것: gh (로그인된 상태, `gh auth login`), 그 계정의 winget-pkgs 포크
set -euo pipefail
cd "$(dirname "$0")/.."
VER="${1:-$(sed -n 's/^  "version": "\(.*\)",$/\1/p' windows/package.json)}"
ID=su-ram.Typefall
DIR="manifests/s/su-ram/Typefall/$VER"
UPSTREAM=microsoft/winget-pkgs
URL="https://github.com/su-ram/typefall/releases/download/v$VER/Typefall-$VER-win-x64.exe"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

echo "1/3 $VER 설치 파일 확인"
curl -fsSL -o "$TMP/setup.exe" "$URL" || { echo "설치 파일이 없습니다: $URL"; exit 1; }
SHA=$(shasum -a 256 "$TMP/setup.exe" | awk '{print toupper($1)}')
echo "    sha256 $SHA"

head_line() { echo "# yaml-language-server: \$schema=https://aka.ms/winget-manifest.$1.1.28.0.schema.json"; echo; }
{ head_line version; cat <<Y
PackageIdentifier: $ID
PackageVersion: $VER
DefaultLocale: en-US
ManifestType: version
ManifestVersion: 1.28.0
Y
} > "$TMP/$ID.yaml"
{ head_line installer; cat <<Y
PackageIdentifier: $ID
PackageVersion: $VER
InstallerLocale: en-US
InstallerType: nullsoft
Scope: user
InstallModes:
- interactive
- silent
- silentWithProgress
UpgradeBehavior: install
ReleaseDate: $(date -u +%Y-%m-%d)
Installers:
- Architecture: x64
  InstallerUrl: $URL
  InstallerSha256: $SHA
ManifestType: installer
ManifestVersion: 1.28.0
Y
} > "$TMP/$ID.installer.yaml"
{ head_line defaultLocale; cat <<Y
PackageIdentifier: $ID
PackageVersion: $VER
PackageLocale: en-US
Publisher: su-ram
PublisherUrl: https://github.com/su-ram
PublisherSupportUrl: https://github.com/su-ram/typefall/issues
PackageName: Typefall
PackageUrl: https://github.com/su-ram/typefall
License: MIT
LicenseUrl: https://github.com/su-ram/typefall/blob/main/LICENSE
Copyright: Copyright (c) 2026 Typefall contributors
ShortDescription: Snow, stardust, cherry blossoms and more that fall across your whole screen as you type.
Description: |-
  Typefall draws gentle effects over your entire screen while you type: snow, stardust, cherry blossoms, bubbles,
  cat paws, a pixel-art flower garden with tiny parachuting animals, or an emoji of your choice. Choose the effect,
  a pastel or rainbow color, and the particle amount from the tray menu. The overlay is transparent and
  click-through, so it never gets in the way.

  Typefall uses a global keyboard hook only to detect that you are typing. Key contents are never stored or
  sent anywhere; the app only counts keystrokes. The full source code is public.
Moniker: typefall
Tags:
- effects
- overlay
- particles
- pixel-art
- snow
- tray
- typing
ReleaseNotesUrl: https://github.com/su-ram/typefall/releases/tag/v$VER
ManifestType: defaultLocale
ManifestVersion: 1.28.0
Y
} > "$TMP/$ID.locale.en-US.yaml"

if [ -n "${DRY_RUN:-}" ]; then
  for f in "$TMP"/*.yaml; do echo "--- $(basename "$f")"; cat "$f"; done
  exit 0
fi

command -v gh >/dev/null || { echo "gh 가 없습니다. brew install gh 후 gh auth login 을 먼저 하세요"; exit 1; }
echo "2/3 포크에 매니페스트 올리기"
ME=$(gh api user --jq .login)
FORK="$ME/winget-pkgs"
BRANCH="$ID-$VER"
OPEN=$(gh pr list --repo "$UPSTREAM" --head "$BRANCH" --author "$ME" --state open --json url --jq '.[0].url // ""')
[ -z "$OPEN" ] || { echo "이미 신청했습니다: $OPEN"; exit 0; }
gh repo sync "$FORK" --source "$UPSTREAM" --branch master
BASE=$(gh api "repos/$FORK/git/ref/heads/master" --jq .object.sha)
TITLE="New version: $ID version $VER"
if gh api "repos/$FORK/git/ref/heads/$BRANCH" --silent 2>/dev/null; then   # 전에 하다 멈춘 브랜치면 처음부터 다시
  gh api -X PATCH "repos/$FORK/git/refs/heads/$BRANCH" -f sha="$BASE" -F force=true --silent
else
  gh api "repos/$FORK/git/refs" -f ref="refs/heads/$BRANCH" -f sha="$BASE" --silent
fi
for f in "$ID.installer.yaml" "$ID.locale.en-US.yaml" "$ID.yaml"; do
  gh api -X PUT "repos/$FORK/contents/$DIR/$f" -f message="$TITLE" -f branch="$BRANCH" -f content="$(base64 < "$TMP/$f" | tr -d '\n')" --silent
done

echo "3/3 PR 열기"
gh pr create --repo "$UPSTREAM" --base master --head "$ME:$BRANCH" --title "$TITLE" \
  --body "Updates $ID to $VER. Release notes: https://github.com/su-ram/typefall/releases/tag/v$VER"
