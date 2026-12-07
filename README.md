# RasdTerm (by Rasdar)

**Security-First DevSecOps, Cloud, and SysOps Terminal Workstation**

**Website:** https://rasdar-io.web.app/rasdterm

[![Latest Release](https://img.shields.io/github/v/release/rasdar-io/RasdTerm-releases?style=flat-square&color=10b981)](https://github.com/rasdar-io/RasdTerm-releases/releases/latest)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-0ea5e9?style=flat-square)](https://github.com/rasdar-io/RasdTerm-releases/releases/latest)
[![Freeware](https://img.shields.io/badge/price-Free%20Forever-64748b?style=flat-square)](https://github.com/rasdar-io/RasdTerm-releases/releases/latest)

**RasdTerm** is a security-hardened, environment-aware SSH, SFTP, RDP, VNC, Serial, and local shell workstation built by **Rasdar** for infrastructure operators, MSPs, and DevSecOps engineers. Every installer ships with Electron hardening fuses verified at build time and automatic update support.

Part of the **[Rasdar](https://rasdar-io.web.app/)** operational suite alongside **[Rasdar One](https://rasdar-io.web.app/one)** (modular MSP & infrastructure platform featuring **RasdNet**, **RasdCore**, **RasdID**, **RasdPay**, **RasdDesk**, **RasdVault**, **RasdShield**, and **RasdInsight** - coming soon).

---

## Downloads

Download the latest installers and `SHA256SUMS.txt` from the [Latest Release](https://github.com/rasdar-io/RasdTerm-releases/releases/latest):

| Platform | Architecture | Format | Notes |
| :--- | :--- | :--- | :--- |
| **Windows** | `x64` | NSIS Installer (`.exe`) | Auto-updates supported |
| **macOS** | Apple Silicon (`arm64`) | Disk Image (`.dmg`) | Update notifications enabled |
| **Linux** | `x64` | `.AppImage` / `.deb` | Auto-updates supported |
| **All** | - | `SHA256SUMS.txt` | Build checksums |

### Install via CLI (SHA-256 Verified)

**Windows (PowerShell):**
```powershell
irm https://rasdar-io.web.app/rasdterm/install.ps1 | iex
# Silent install:
$env:RASDTERM_SILENT='1'; irm https://rasdar-io.web.app/rasdterm/install.ps1 | iex
```

**Linux / macOS (Apple Silicon):**
```bash
curl -fsSL https://rasdar-io.web.app/rasdterm/install.sh | bash
```

**Debian / Ubuntu Direct (`apt`):**
```bash
curl -fLO https://github.com/rasdar-io/RasdTerm-releases/releases/download/v1.0.7/RasdTerm-1.0.7-linux-amd64.deb
curl -fLO https://github.com/rasdar-io/RasdTerm-releases/releases/download/v1.0.7/SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt --ignore-missing
sudo apt-get install -y ./RasdTerm-1.0.7-linux-amd64.deb
```

**GitHub CLI (`gh`):**
```bash
gh release download --repo rasdar-io/RasdTerm-releases --pattern "SHA256SUMS.txt" --pattern "*.exe"
```

---

## Verify Checksums

Compare the downloaded installer against `SHA256SUMS.txt` from the release page:

**Windows (PowerShell):**
```powershell
Get-FileHash .\RasdTerm-1.0.7-win-x64-installer.exe -Algorithm SHA256
```

**Linux / macOS:**
```bash
sha256sum -c SHA256SUMS.txt --ignore-missing
# or on macOS:
shasum -a 256 RasdTerm-*.dmg
```

> [!NOTE]
> Current builds are unsigned. On first launch, Windows SmartScreen or macOS Gatekeeper may show an unrecognized publisher prompt until code-signing certificates are added.

---

## Key Capabilities

- **4-Zone Obsidian Cockpit**: Environment-coded session tabs (`PROD`, `STG`, `DEV`), centered Quick Jump (`Ctrl+K`), split layouts (`1x1`, `2x1`, `2x2`), inline Follow-SSH SFTP, and live telemetry bar.
- **Zero-Clipboard Secret Vault & OpenBao (`Ctrl+Alt+V`)**: OS-encrypted local secret vault (Windows DPAPI / macOS Keychain / Linux Secret Service) and OpenBao KV v2 client that inject secrets directly into PTY stdin without touching the clipboard.
- **Production Safety Guard & Live Secret Masking**: Typed and screen-buffer guardrails before destructive commands run on `PROD`, plus real-time terminal masking and multi-chunk PEM/PGP/PuTTY `.ppk` redaction in session logs.
- **Parallel Fleet Runner & MultiExec (`Ctrl+Alt+E`)**: Execute commands across multiple SSH hosts concurrently with redacted Markdown incident reports, or mirror keystrokes under a guarded `LIVE BROADCAST` interlock.
- **Global SSH Tunnels (`Ctrl+Alt+T`) & NetTools (`Ctrl+Alt+N`)**: Manage all `-L` / `-R` / `-D` forwards across active tabs and run built-in TCP port scans, DNS lookups, ping, traceroute, and NIC inspection without shell injection.
- **Cloud & Kubernetes Context HUD (`Ctrl+Alt+K`)**: Inspect and switch `KUBECONFIG` contexts and view AWS, Azure, GCP, and OpenBao session state.
- **Automation Runbooks & Safe Macros**: 52 built-in DevSecOps, Cloud, SRE, and SysOps runbooks across 8 categories (System, Network, Security, Containers, Cloud, Databases, DevOps, Windows) with `{{variable}}` prompts, block execution by default (`# mode: exec`, or `# mode: line` to opt out) across SSH and local Windows/macOS/Linux shells, and prompt-aware macro recording with secret placeholders.
- **v1.0.7 block script execution**: Automation scripts now execute as a single block by default across SSH and local shells (PowerShell, CMD, WSL, Git Bash, bash/zsh/fish) via self-deleting private temp scripts instead of typing line by line.
- **v1.0.6 workflow upgrades**: `+` opens your default shell in one click with a chevron menu for PowerShell, WSL, CMD and recent SSH hosts; update and Vault/OpenBao status live in the footer next to `MASK`; PROD/STG/DEV tabs and terminal rims are color-tinted; `Ctrl+K` has Hosts, Runbooks, Vault, Tunnels and Recent tabs with pinned favorites; split panes get a title strip with a Broadcast toggle; Settings gains a Recommended Defaults card and search highlighting.
- **SSH Hygiene, Audit Viewer & Workstation Lock (`Ctrl+Alt+L`)**: Inspect SSH keys/`known_hosts`, search redacted session transcripts, and lock the cockpit with clipboard clearing.

---

## Security & Hardening

Every release binary is checked post-build for Electron Fuses:

- `OnlyLoadAppFromAsar = Enabled`
- `EnableEmbeddedAsarIntegrityValidation = Enabled`
- `EnableCookieEncryption = Enabled`
- `EnableNodeCliInspectArguments = Disabled`

Per-user data is stored outside the program install folder (`%APPDATA%\alphagate` on Windows: `home\.ssh\config`, `Keys\`, `Scripts\`, encrypted vault, and logs), so app updates and uninstalls preserve your keys, scripts, and settings. Drop SSH private keys into `Keys\` to auto-generate connection profiles on startup.

---

## Publisher

**Rasdar** - Local-first infrastructure operations, DevSecOps tooling, and modular MSP/network monitoring software (**RasdTerm** and **Rasdar One**) for MENA & global teams.

- Rasdar Website: [rasdar-io.web.app](https://rasdar-io.web.app/)
- Rasdar One: [rasdar-io.web.app/one](https://rasdar-io.web.app/one)
- RasdTerm Website: [rasdar-io.web.app/rasdterm](https://rasdar-io.web.app/rasdterm)
- LinkedIn: [linkedin.com/company/rasdar](https://www.linkedin.com/company/rasdar)
- Releases: [github.com/rasdar-io/RasdTerm-releases](https://github.com/rasdar-io/RasdTerm-releases/releases)

---

## License & Attribution

Free to download and use (closed-source binary distribution).
Copyright (c) 2026 Rasdar. Built on upstream [electerm](https://github.com/electerm/electerm) (Copyright (c) since 2017 ZHAO Xudong, MIT License).
