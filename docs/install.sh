#!/usr/bin/env bash
# AlphaGateTerm Linux & macOS CLI Installer
# Fetches the latest release from GitHub, verifies SHA-256 against SHA256SUMS.txt, and installs.
# Optional: ALPHAGATETERM_FORMAT=appimage bash install.sh (on Linux to force AppImage instead of .deb)

set -euo pipefail

REPO="abdulrahman-a-muhammad0/AlphaGateTerm-releases"
API_URL="https://api.github.com/repos/${REPO}/releases/latest"

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Error: required command '$1' is not installed." >&2
    exit 1
  }
}

need_cmd curl
need_cmd awk
need_cmd grep
need_cmd sed

OS="$(uname -s)"
ARCH="$(uname -m)"

case "$OS" in
  Linux)
    if [[ "$ARCH" != "x86_64" && "$ARCH" != "amd64" ]]; then
      echo "Error: Linux installers currently target x86_64/amd64 (detected: $ARCH)." >&2
      exit 1
    fi
    if [[ "${ALPHAGATETERM_FORMAT:-}" == "appimage" ]]; then
      ASSET_PATTERN='\.AppImage"$'
    elif command -v dpkg >/dev/null 2>&1 && command -v apt-get >/dev/null 2>&1; then
      ASSET_PATTERN='\.deb"$'
    else
      ASSET_PATTERN='\.AppImage"$'
    fi
    ;;
  Darwin)
    if [[ "$ARCH" != "arm64" && "$ARCH" != "aarch64" ]]; then
      echo "Error: macOS builds currently target Apple Silicon (arm64) (detected: $ARCH)." >&2
      exit 1
    fi
    ASSET_PATTERN='\.dmg"$'
    ;;
  *)
    echo "Error: unsupported OS '$OS'. Use install.ps1 on Windows PowerShell." >&2
    exit 1
    ;;
esac

echo "Fetching latest AlphaGateTerm release metadata..."
RELEASE_JSON="$(curl -fsSL -H 'Accept: application/vnd.github+json' -H 'User-Agent: AlphaGateTerm-CLI-Installer' "$API_URL")"

URLS="$(printf '%s\n' "$RELEASE_JSON" | grep -oE '"browser_download_url"[[:space:]]*:[[:space:]]*"[^"]+"' | sed -E 's/.*"([^"]+)"/\1/')"

ASSET_URL="$(printf '%s\n' "$URLS" | grep -E "$ASSET_PATTERN" | grep -vE '\.blockmap$' | head -n1 || true)"
SUMS_URL="$(printf '%s\n' "$URLS" | grep -E '/SHA256SUMS\.txt$' | head -n1 || true)"

if [[ -z "$ASSET_URL" ]]; then
  echo "Error: matching installer asset not found in latest release." >&2
  exit 1
fi
if [[ -z "$SUMS_URL" ]]; then
  echo "Error: SHA256SUMS.txt not found in latest release; refusing unverified download." >&2
  exit 1
fi

ASSET_NAME="$(basename "$ASSET_URL")"
TMPDIR_WORK="$(mktemp -d)"
cleanup() {
  rm -rf "$TMPDIR_WORK"
}
trap cleanup EXIT

echo "Downloading ${ASSET_NAME}..."
curl -fSL "$ASSET_URL" -o "${TMPDIR_WORK}/${ASSET_NAME}"
curl -fSL "$SUMS_URL" -o "${TMPDIR_WORK}/SHA256SUMS.txt"

EXPECTED_HASH="$(awk -v file="$ASSET_NAME" '$2 == file || $2 == ("*" file) { print tolower($1); exit }' "${TMPDIR_WORK}/SHA256SUMS.txt")"
if [[ -z "$EXPECTED_HASH" ]]; then
  echo "Error: no SHA-256 entry for ${ASSET_NAME} inside SHA256SUMS.txt." >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  ACTUAL_HASH="$(sha256sum "${TMPDIR_WORK}/${ASSET_NAME}" | awk '{ print tolower($1) }')"
elif command -v shasum >/dev/null 2>&1; then
  ACTUAL_HASH="$(shasum -a 256 "${TMPDIR_WORK}/${ASSET_NAME}" | awk '{ print tolower($1) }')"
else
  echo "Error: neither sha256sum nor shasum is available to verify download." >&2
  exit 1
fi

if [[ "$ACTUAL_HASH" != "$EXPECTED_HASH" ]]; then
  echo "Error: SHA-256 mismatch for ${ASSET_NAME} (expected ${EXPECTED_HASH}, got ${ACTUAL_HASH})." >&2
  exit 1
fi

echo "SHA-256 verified: ${ACTUAL_HASH}"

case "$ASSET_NAME" in
  *.deb)
    echo "Installing Debian/Ubuntu package..."
    if [[ "$(id -u)" -eq 0 ]]; then
      apt-get install -y "${TMPDIR_WORK}/${ASSET_NAME}"
    else
      sudo apt-get install -y "${TMPDIR_WORK}/${ASSET_NAME}"
    fi
    echo "AlphaGateTerm installed. Launch with 'alphagate' or your desktop launcher."
    ;;
  *.AppImage)
    mkdir -p "${HOME}/.local/bin"
    DEST="${HOME}/.local/bin/alphagateterm"
    install -m 0755 "${TMPDIR_WORK}/${ASSET_NAME}" "$DEST"
    echo "AlphaGateTerm AppImage installed at ${DEST}."
    echo "Ensure \${HOME}/.local/bin is on your PATH, then run: alphagateterm"
    ;;
  *.dmg)
    MOUNT_POINT="$(mktemp -d)"
    detach_dmg() {
      hdiutil detach "$MOUNT_POINT" -quiet >/dev/null 2>&1 || true
      rm -rf "$MOUNT_POINT"
    }
    echo "Mounting ${ASSET_NAME}..."
    hdiutil attach "${TMPDIR_WORK}/${ASSET_NAME}" -mountpoint "$MOUNT_POINT" -nobrowse -quiet
    trap 'detach_dmg; cleanup' EXIT
    APP_SRC="$(find "$MOUNT_POINT" -maxdepth 2 -name '*.app' -print -quit)"
    if [[ -z "$APP_SRC" ]]; then
      echo "Error: could not locate .app bundle inside DMG." >&2
      exit 1
    fi
    APP_NAME="$(basename "$APP_SRC")"
    rm -rf "/Applications/${APP_NAME}"
    cp -R "$APP_SRC" "/Applications/${APP_NAME}"
    detach_dmg
    trap cleanup EXIT
    echo "Installed /Applications/${APP_NAME}."
    ;;
esac
