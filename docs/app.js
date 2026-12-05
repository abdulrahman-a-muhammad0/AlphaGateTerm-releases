(() => {
  const REPO = 'abdulrahman-a-muhammad0/AlphaGateTerm-releases'
  const FALLBACK_TAG = 'v1.0.0'

  const verifyCommands = {
    win: (file) => `Get-FileHash .\\${file} -Algorithm SHA256\n# Compare output against SHA256SUMS.txt from the release page`,
    linux: (file) => `sha256sum -c SHA256SUMS.txt --ignore-missing\n# Or check directly:\nsha256sum ./${file}`,
    mac: (file) => `shasum -a 256 ./${file}\n# Compare output against SHA256SUMS.txt from the release page`
  }

  let currentTag = FALLBACK_TAG
  let activeFiles = {
    win: `AlphaGateTerm-1.0.0-win-x64-installer.exe`,
    mac: `AlphaGateTerm-1.0.0-mac-arm64.dmg`,
    linux: `AlphaGateTerm-1.0.0-linux-x86_64.AppImage`,
    deb: `AlphaGateTerm-1.0.0-linux-amd64.deb`
  }
  const PAGES_BASE = 'https://abdulrahman-a-muhammad0.github.io/AlphaGateTerm-releases'
  let currentVerifyTab = detectOS() === 'mac' ? 'mac' : detectOS() === 'linux' ? 'linux' : 'win'
  let currentCliTab = detectOS() === 'mac' ? 'mac-dmg' : detectOS() === 'linux' ? 'linux-deb' : 'win-script'

  function detectOS () {
    const ua = (navigator.userAgent || '').toLowerCase()
    const plat = (navigator.platform || '').toLowerCase()
    if (ua.includes('win') || plat.includes('win')) return 'win'
    if (ua.includes('mac') || plat.includes('mac')) return 'mac'
    if (ua.includes('linux') || plat.includes('linux')) return 'linux'
    return 'win'
  }

  function formatSize (bytes) {
    if (!bytes) return ''
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  function renderVerifyCommand () {
    const codeEl = document.getElementById('verify-command')
    if (!codeEl) return
    const fn = verifyCommands[currentVerifyTab] || verifyCommands.win
    codeEl.textContent = fn(activeFiles[currentVerifyTab])
  }

  function setupPreviewTabs () {
    const tabs = document.querySelectorAll('[data-preview-tab]')
    const panes = document.querySelectorAll('[data-preview-pane]')
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-preview-tab')
        tabs.forEach(t => {
          const active = t === tab
          t.classList.toggle('active', active)
          t.setAttribute('aria-selected', String(active))
        })
        panes.forEach(p => {
          p.classList.toggle('active', p.getAttribute('data-preview-pane') === target)
        })
      })
    })
  }

  function setupVerifyTabs () {
    const tabs = document.querySelectorAll('[data-verify-tab]')
    const activate = (key) => {
      currentVerifyTab = key
      tabs.forEach(t => {
        const active = t.getAttribute('data-verify-tab') === key
        t.classList.toggle('active', active)
        t.setAttribute('aria-selected', String(active))
      })
      renderVerifyCommand()
    }
    tabs.forEach(tab => {
      tab.addEventListener('click', () => activate(tab.getAttribute('data-verify-tab')))
    })
    activate(currentVerifyTab)

    const copyBtn = document.getElementById('copy-verify-btn')
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const text = document.getElementById('verify-command')?.textContent || ''
        try {
          await navigator.clipboard.writeText(text)
          const prev = copyBtn.textContent
          copyBtn.textContent = 'Copied'
          setTimeout(() => { copyBtn.textContent = prev }, 1600)
        } catch {}
      })
    }
  }

  function applyPrimaryOS (winAsset, macAsset, appImageAsset) {
    const os = detectOS()
    const btn = document.getElementById('hero-download-btn')
    const label = document.getElementById('hero-download-label')
    const meta = document.getElementById('hero-download-meta')
    const cardMap = { win: 'card-win', mac: 'card-mac', linux: 'card-linux' }
    const card = document.getElementById(cardMap[os])
    if (card) card.classList.add('recommended')

    if (!btn || !label || !meta) return
    if (os === 'win' && winAsset) {
      btn.href = winAsset.url
      label.textContent = `Download for Windows (${currentTag})`
      meta.textContent = [winAsset.name, winAsset.size, 'Windows 10/11 x64'].filter(Boolean).join(' · ')
    } else if (os === 'mac' && macAsset) {
      btn.href = macAsset.url
      label.textContent = `Download for macOS (${currentTag})`
      meta.textContent = [macAsset.name, macAsset.size, 'Apple Silicon arm64'].filter(Boolean).join(' · ')
    } else if (os === 'linux' && appImageAsset) {
      btn.href = appImageAsset.url
      label.textContent = `Download for Linux (${currentTag})`
      meta.textContent = [appImageAsset.name, appImageAsset.size, 'AppImage & .deb available'].filter(Boolean).join(' · ')
    }
  }

  async function hydrateLatestRelease () {
    const fallbackBase = `https://github.com/${REPO}/releases/download/${FALLBACK_TAG}`
    let winAsset = { name: activeFiles.win, url: `${fallbackBase}/${activeFiles.win}`, size: '' }
    let macAsset = { name: activeFiles.mac, url: `${fallbackBase}/${activeFiles.mac}`, size: '' }
    let appImageAsset = { name: activeFiles.linux, url: `${fallbackBase}/${activeFiles.linux}`, size: '' }
    let debAsset = { name: 'AlphaGateTerm-1.0.0-linux-amd64.deb', url: `${fallbackBase}/AlphaGateTerm-1.0.0-linux-amd64.deb`, size: '' }
    let sumsUrl = `https://github.com/${REPO}/releases/latest/download/SHA256SUMS.txt`

    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' }
      })
      if (res.ok) {
        const rel = await res.json()
        if (rel.tag_name) currentTag = rel.tag_name
        const assets = rel.assets || []
        const find = (re) => assets.find(a => re.test(a.name) && !a.name.endsWith('.blockmap'))
        const w = find(/\.exe$/i)
        const m = find(/\.dmg$/i)
        const a = find(/\.AppImage$/i)
        const d = find(/\.deb$/i)
        const s = find(/^SHA256SUMS\.txt$/i)

        if (w) winAsset = { name: w.name, url: w.browser_download_url, size: formatSize(w.size) }
        if (m) macAsset = { name: m.name, url: m.browser_download_url, size: formatSize(m.size) }
        if (a) appImageAsset = { name: a.name, url: a.browser_download_url, size: formatSize(a.size) }
        if (d) debAsset = { name: d.name, url: d.browser_download_url, size: formatSize(d.size) }
        if (s) sumsUrl = s.browser_download_url

        activeFiles = {
          win: winAsset.name,
          mac: macAsset.name,
          linux: appImageAsset.name,
          deb: debAsset.name
        }
        const date = rel.published_at ? rel.published_at.slice(0, 10) : ''
        const metaEl = document.getElementById('release-meta-text')
        if (metaEl && date) {
          metaEl.textContent = `Published ${date} · Electron Fuses verified · Signed-off SHA-256 checksums`
        }
      }
    } catch {}

    const navVer = document.getElementById('nav-version')
    const headVer = document.getElementById('release-version-heading')
    if (navVer) navVer.textContent = currentTag
    if (headVer) headVer.textContent = currentTag

    const setLink = (id, asset) => {
      const el = document.getElementById(id)
      if (el && asset?.url) el.href = asset.url
    }
    setLink('dl-win', winAsset)
    setLink('dl-mac', macAsset)
    setLink('dl-linux-appimage', appImageAsset)
    setLink('dl-linux-deb', debAsset)

    for (const id of ['dl-sums-inline', 'dl-sums-btn']) {
      const el = document.getElementById(id)
      if (el) el.href = sumsUrl
    }

    const setMeta = (id, text) => {
      const el = document.getElementById(id)
      if (el) el.textContent = text
    }
    setMeta('meta-win', [winAsset.name, winAsset.size].filter(Boolean).join(' · '))
    setMeta('meta-mac', [macAsset.name, macAsset.size].filter(Boolean).join(' · '))
    setMeta('meta-linux', [appImageAsset.name, appImageAsset.size && debAsset.size ? `${appImageAsset.size} / ${debAsset.size}` : ''].filter(Boolean).join(' · '))

    applyPrimaryOS(winAsset, macAsset, appImageAsset)
    renderVerifyCommand()
    renderCliCommand()
  }

  function renderCliCommand () {
    const codeEl = document.getElementById('cli-command')
    const linkEl = document.getElementById('cli-script-link')
    if (!codeEl) return
    const dlBase = `https://github.com/${REPO}/releases/download/${currentTag}`
    const commands = {
      'win-script':
`# PowerShell (interactive, verifies SHA-256 automatically):
irm ${PAGES_BASE}/install.ps1 | iex

# Silent unattended install (/S):
$env:ALPHAGATETERM_SILENT='1'; irm ${PAGES_BASE}/install.ps1 | iex`,
      'win-manual':
`curl.exe -fLO "${dlBase}/${activeFiles.win}"
curl.exe -fLO "${dlBase}/SHA256SUMS.txt"
powershell -NoProfile -Command "Get-FileHash '.\\${activeFiles.win}' -Algorithm SHA256 | Format-List; Select-String '${activeFiles.win}' .\\SHA256SUMS.txt"
.\\${activeFiles.win} /S`,
      'linux-deb':
`curl -fLO "${dlBase}/${activeFiles.deb}"
curl -fLO "${dlBase}/SHA256SUMS.txt"
sha256sum -c SHA256SUMS.txt --ignore-missing
sudo apt-get install -y "./${activeFiles.deb}"`,
      'linux-appimage':
`curl -fLO "${dlBase}/${activeFiles.linux}"
curl -fLO "${dlBase}/SHA256SUMS.txt"
sha256sum -c SHA256SUMS.txt --ignore-missing
chmod +x "./${activeFiles.linux}" && "./${activeFiles.linux}"`,
      'unix-script':
`# Linux (.deb or AppImage) & macOS Apple Silicon (verifies SHA-256 automatically):
curl -fsSL ${PAGES_BASE}/install.sh | bash

# Force Linux AppImage instead of .deb:
curl -fsSL ${PAGES_BASE}/install.sh | ALPHAGATETERM_FORMAT=appimage bash`,
      'mac-dmg':
`curl -fLO "${dlBase}/${activeFiles.mac}"
curl -fLO "${dlBase}/SHA256SUMS.txt"
shasum -a 256 "./${activeFiles.mac}" && grep "${activeFiles.mac}" SHA256SUMS.txt
hdiutil attach "./${activeFiles.mac}" -nobrowse && cp -R /Volumes/AlphaGateTerm*/AlphaGateTerm.app /Applications/`,
      'gh-cli':
`# Requires GitHub CLI (https://cli.github.com/):
gh release download ${currentTag} --repo ${REPO} --pattern "${activeFiles.win}" --pattern "SHA256SUMS.txt"   # Windows
gh release download ${currentTag} --repo ${REPO} --pattern "${activeFiles.deb}" --pattern "SHA256SUMS.txt"   # Linux .deb
gh release download ${currentTag} --repo ${REPO} --pattern "${activeFiles.mac}" --pattern "SHA256SUMS.txt"   # macOS arm64`
    }
    codeEl.textContent = commands[currentCliTab] || commands['win-script']
    if (linkEl) {
      if (currentCliTab === 'win-script') {
        linkEl.href = `${PAGES_BASE}/install.ps1`
        linkEl.hidden = false
      } else if (currentCliTab === 'unix-script') {
        linkEl.href = `${PAGES_BASE}/install.sh`
        linkEl.hidden = false
      } else {
        linkEl.hidden = true
      }
    }
  }

  function setupCliTabs () {
    const tabs = document.querySelectorAll('[data-cli-tab]')
    const activate = (key) => {
      currentCliTab = key
      tabs.forEach(t => {
        const active = t.getAttribute('data-cli-tab') === key
        t.classList.toggle('active', active)
        t.setAttribute('aria-selected', String(active))
      })
      renderCliCommand()
    }
    tabs.forEach(tab => {
      tab.addEventListener('click', () => activate(tab.getAttribute('data-cli-tab')))
    })
    activate(currentCliTab)

    const copyBtn = document.getElementById('copy-cli-btn')
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const text = document.getElementById('cli-command')?.textContent || ''
        try {
          await navigator.clipboard.writeText(text)
          const prev = copyBtn.textContent
          copyBtn.textContent = 'Copied'
          setTimeout(() => { copyBtn.textContent = prev }, 1600)
        } catch {}
      })
    }
  }

  function setupFeatureExplorer () {
    const items = document.querySelectorAll('[data-feature]')
    const panes = document.querySelectorAll('[data-feature-pane]')
    const stageTitle = document.getElementById('feature-stage-title')
    const titles = {
      cockpit: 'Obsidian Cockpit & PROD Guard',
      vault: 'Zero-Clipboard Vault & OpenBao',
      masking: 'Live Secret Masking & Redaction',
      fleet: 'Parallel Fleet Runner & MultiExec',
      tunnels: 'Global SSH Tunnel Manager',
      cloud: 'Cloud & Kubernetes Context HUD',
      nettools: 'Built-In Network Diagnostics',
      runbooks: '27 Built-In Runbooks & Safe Macros',
      audit: 'SSH Hygiene, Audit & Cockpit Lock'
    }

    items.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-feature')
        items.forEach(i => {
          const active = i === btn
          i.classList.toggle('active', active)
          i.setAttribute('aria-selected', String(active))
        })
        panes.forEach(p => {
          p.classList.toggle('active', p.getAttribute('data-feature-pane') === key)
        })
        if (stageTitle && titles[key]) {
          stageTitle.textContent = `Interactive Preview · ${titles[key]}`
        }
      })
    })

    // 1. Cockpit & PROD Guard
    let currentEnv = 'prod'
    let lastCmd = ''
    const envBtns = document.querySelectorAll('[data-cockpit-env]')
    const cmdBtns = document.querySelectorAll('[data-cockpit-cmd]')
    const promptEl = document.getElementById('cockpit-demo-prompt')
    const cmdOutEl = document.getElementById('cockpit-demo-cmd')
    const resOutEl = document.getElementById('cockpit-demo-result')
    const envPrompts = {
      prod: 'ops@prod-k8s-eu-01:~$',
      stg: 'ops@stg-api-02:~$',
      dev: 'ops@sandbox-01:~$'
    }

    function runCockpitDemo (cmd) {
      if (!promptEl || !cmdOutEl || !resOutEl) return
      promptEl.textContent = envPrompts[currentEnv]
      cmdOutEl.textContent = cmd || 'Select a command above to simulate execution...'
      if (!cmd) return
      const isDanger = /terraform destroy|rm -rf/.test(cmd)
      if (currentEnv === 'prod' && isDanger) {
        resOutEl.className = 'term-line t-danger'
        resOutEl.textContent = `[PROD SAFETY GUARD] Blocked "${cmd}" on PROD session. Explicit confirmation required.`
      } else if (isDanger) {
        resOutEl.className = 'term-line t-muted'
        resOutEl.textContent = `[${currentEnv.toUpperCase()}] Executed cleanly (exit 0). Guardrails reserve hard pause for PROD tabs.`
      } else {
        resOutEl.className = 'term-line t-ok'
        resOutEl.textContent = `[${currentEnv.toUpperCase()}] NAME: api-gateway-7f8d READY: 1/1 STATUS: Running (exit 0 · 28ms)`
      }
    }

    envBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        currentEnv = btn.getAttribute('data-cockpit-env')
        envBtns.forEach(b => b.classList.toggle('active', b === btn))
        runCockpitDemo(lastCmd)
      })
    })
    cmdBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        lastCmd = btn.getAttribute('data-cockpit-cmd')
        runCockpitDemo(lastCmd)
      })
    })

    // 2. Zero-Clipboard Vault & OpenBao
    const vaultBtns = document.querySelectorAll('[data-vault-src]')
    const vaultInjectBtns = document.querySelectorAll('[data-vault-inject]')
    const vaultMeta1 = document.getElementById('vault-meta-1')
    const vaultMeta2 = document.getElementById('vault-meta-2')
    const vaultStatus = document.getElementById('vault-inject-status')
    const clipState = document.getElementById('vault-clipboard-state')

    vaultBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-vault-src')
        vaultBtns.forEach(b => b.classList.toggle('active', b === btn))
        if (vaultMeta1 && vaultMeta2) {
          if (src === 'openbao') {
            vaultMeta1.textContent = 'OpenBao KV v2 · https://vault.internal:8200'
            vaultMeta2.textContent = 'OpenBao KV v2 · Namespace prod-ops'
          } else {
            vaultMeta1.textContent = 'OS DPAPI · vault-secrets.enc (0600)'
            vaultMeta2.textContent = 'OS DPAPI · Auto-wipe clipboard disabled'
          }
        }
      })
    })
    vaultInjectBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-vault-inject')
        if (vaultStatus) {
          vaultStatus.textContent = `[injected "${key}" via PTY stdin · masked in log]`
        }
        if (clipState) {
          clipState.textContent = 'OS Clipboard: UNTOUCHED (0 bytes written)'
        }
      })
    })

    // 3. Live Secret Masking
    const maskBtns = document.querySelectorAll('[data-mask-mode]')
    const maskPre = document.getElementById('mask-demo-pre')
    const maskNote = document.getElementById('mask-demo-note')
    const maskedText = `AWS_ACCESS_KEY_ID=[REDACTED:AWS_KEY]\nAuthorization: Bearer [REDACTED:JWT_TOKEN]\n-----BEGIN OPENSSH PRIVATE KEY-----\n[REDACTED:PRIVATE_KEY_BLOCK]\n-----END OPENSSH PRIVATE KEY-----`
    const rawText = `AWS_ACCESS_KEY_ID=AKIAEXAMPLE948271625\nAuthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.sig\n-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAACm5vbmU...\n-----END OPENSSH PRIVATE KEY-----`

    maskBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mask-mode')
        maskBtns.forEach(b => b.classList.toggle('active', b === btn))
        if (maskPre && maskNote) {
          if (mode === 'off') {
            maskPre.textContent = rawText
            maskNote.textContent = 'Masking OFF on display (Audit disk logs remain redacted automatically).'
          } else {
            maskPre.textContent = maskedText
            maskNote.textContent = `MASK=${mode.toUpperCase()} active: screen output masked AND multi-chunk SessionLog scrubber active.`
          }
        }
      })
    })

    // 4. Fleet Runner & MultiExec
    const fleetBtn = document.getElementById('fleet-run-btn')
    const fleetResults = document.getElementById('fleet-demo-results')
    const multiBtn = document.getElementById('multiexec-toggle-btn')
    const multiBanner = document.getElementById('multiexec-banner')

    if (fleetBtn && fleetResults) {
      fleetBtn.addEventListener('click', () => {
        const checked = [...document.querySelectorAll('[data-fleet-host]:checked')].map(el => el.getAttribute('data-fleet-host'))
        if (!checked.length) {
          fleetResults.innerHTML = '<div class="stage-row"><span class="t-danger">Select at least one host to fan out command.</span></div>'
          return
        }
        const nowSec = String(new Date().getSeconds()).padStart(2, '0')
        fleetResults.innerHTML = checked.map((h, idx) =>
          `<div class="stage-row"><code>${h}</code><span class="t-ok">exit 0 &middot; ${24 + idx * 9}ms &middot; SHA-256 report :${nowSec}</span></div>`
        ).join('')
      })
    }
    if (multiBtn && multiBanner) {
      multiBtn.addEventListener('click', () => {
        const armed = multiBanner.hidden
        multiBanner.hidden = !armed
        multiBtn.textContent = armed ? 'Disarm MultiExec' : 'Arm MultiExec'
        multiBtn.classList.toggle('danger-btn', armed)
      })
    }

    // 5. SSH Tunnels
    document.querySelectorAll('[data-tunnel-row]').forEach(row => {
      const btn = row.querySelector('[data-tunnel-toggle]')
      const badge = row.querySelector('[data-tunnel-state]')
      if (!btn || !badge) return
      btn.addEventListener('click', () => {
        const isActive = badge.textContent === 'ACTIVE'
        badge.textContent = isActive ? 'STOPPED' : 'ACTIVE'
        badge.className = isActive ? 'stage-chip' : 'tag-ok'
        btn.textContent = isActive ? 'Start' : 'Stop'
      })
    })

    // 6. Cloud & Kubernetes HUD
    const k8sBtns = document.querySelectorAll('[data-k8s-ctx]')
    const k8sActive = document.getElementById('cloud-k8s-active')
    const awsActive = document.getElementById('cloud-aws-active')
    const chipActive = document.getElementById('cloud-chip-active')
    const k8sProfiles = {
      'prod-eu-central': ['prod-eu-central', 'prod-secops · eu-central-1', 'K8S: prod-eu-central [PROD]'],
      'stg-us-east': ['stg-us-east', 'stg-platform · us-east-1', 'K8S: stg-us-east [STG]'],
      'dev-local': ['docker-desktop', 'dev-sandbox · localstack', 'K8S: docker-desktop [DEV]']
    }
    k8sBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const ctx = btn.getAttribute('data-k8s-ctx')
        k8sBtns.forEach(b => b.classList.toggle('active', b === btn))
        const row = k8sProfiles[ctx]
        if (row && k8sActive && awsActive && chipActive) {
          k8sActive.textContent = row[0]
          awsActive.textContent = row[1]
          chipActive.textContent = row[2]
        }
      })
    })

    // 7. NetTools
    let netTab = 'ports'
    const netBtns = document.querySelectorAll('[data-net-tab]')
    const netRescan = document.getElementById('net-rescan-btn')
    const netPre = document.getElementById('net-demo-pre')
    const netSnapshots = {
      ports: (ms) => `TARGET: 10.24.0.12 (DevOps Preset · 64-port cap)\n22/tcp   [OPEN]    ${ms} ms   OpenSSH\n443/tcp  [OPEN]    ${ms + 2} ms   HTTPS Ingress\n5432/tcp [CLOSED]  ${ms - 1} ms   PostgreSQL\n6443/tcp [OPEN]    ${ms + 4} ms   Kubernetes API\n8200/tcp [OPEN]    ${ms + 1} ms   OpenBao API`,
      dns: () => `QUERY: api.internal.alphagate.local\nA      10.24.0.12   TTL 60\nAAAA   fd00:24::12  TTL 60\nTXT    "v=spf1 -all"\nPTR    prod-api-01.eu-central.internal`,
      nics: () => `eth0    10.24.0.5/24        [LAN/EXT]  MAC 02:42:ac:11:00:05\ntun0    172.18.0.14/16      [VPN]      WireGuard\nlo      127.0.0.1/8         [LOOPBACK]`
    }
    function renderNet (bump = 4) {
      if (netPre && netSnapshots[netTab]) netPre.textContent = netSnapshots[netTab](bump)
    }
    netBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        netTab = btn.getAttribute('data-net-tab')
        netBtns.forEach(b => b.classList.toggle('active', b === btn))
        renderNet(4)
      })
    })
    if (netRescan) {
      netRescan.addEventListener('click', () => {
        netTab = 'ports'
        netBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-net-tab') === 'ports'))
        renderNet(3 + Math.floor(Math.random() * 5))
      })
    }

    // 8. Runbooks
    let currentRunbook = 'k8s'
    const rbBtns = document.querySelectorAll('[data-runbook]')
    const rbInput = document.getElementById('runbook-var-input')
    const rbExec = document.getElementById('runbook-exec-btn')
    const rbPre = document.getElementById('runbook-demo-pre')
    const rbTemplates = {
      k8s: { def: 'payments', cmd: (v) => `kubectl get pods -n ${v} --field-selector=status.phase!=Running\n# 0 unhealthy pods in ${v} · temp script self-deleted` },
      tls: { def: 'api.example.com:443', cmd: (v) => `openssl s_client -connect ${v} -servername ${v.split(':')[0]} </dev/null\n# notAfter=2027-03-14T00:00:00Z (VALID 98 days)` },
      disk: { def: '/var/lib/docker', cmd: (v) => `df -h ${v} && docker system df\n# Reclaimable build cache: 4.2 GB (dry-run ready)` }
    }
    function renderRunbook () {
      const tpl = rbTemplates[currentRunbook]
      const val = (rbInput?.value || tpl.def).trim() || tpl.def
      if (rbPre) rbPre.textContent = `# mode: exec (streams via 0600 self-deleting temp runner)\n${tpl.cmd(val)}`
    }
    rbBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        currentRunbook = btn.getAttribute('data-runbook')
        rbBtns.forEach(b => b.classList.toggle('active', b === btn))
        if (rbInput) rbInput.value = rbTemplates[currentRunbook].def
        renderRunbook()
      })
    })
    if (rbExec) rbExec.addEventListener('click', renderRunbook)
    if (rbInput) rbInput.addEventListener('input', renderRunbook)

    // 9. Audit & Lock
    const auditInput = document.getElementById('audit-filter-input')
    const auditPre = document.getElementById('audit-demo-pre')
    const auditTerm = document.getElementById('audit-demo-terminal')
    const lockBtn = document.getElementById('audit-lock-btn')
    const unlockBtn = document.getElementById('audit-unlock-btn')
    const lockOverlay = document.getElementById('audit-lock-overlay')
    const auditLines = [
      '2026-12-05T21:14:02Z [PROD] ssh key ed25519 SHA256:9xKp...verified',
      '2026-12-05T21:14:19Z [PROD] export TOKEN=[REDACTED:BEARER_TOKEN]',
      '2026-12-05T21:14:44Z [PROD] kubectl rollout status deploy/api-gateway (exit 0)',
      '2026-12-05T21:15:08Z [SHA-256] Incident bundle integrity digest ready'
    ]
    if (auditInput && auditPre) {
      auditInput.addEventListener('input', () => {
        const q = auditInput.value.trim().toLowerCase()
        const filtered = q ? auditLines.filter(l => l.toLowerCase().includes(q)) : auditLines
        auditPre.textContent = filtered.length ? filtered.join('\n') : 'No matching redacted audit lines.'
      })
    }
    if (lockBtn && unlockBtn && lockOverlay && auditTerm) {
      lockBtn.addEventListener('click', () => {
        auditTerm.classList.add('stage-blur')
        lockOverlay.hidden = false
      })
      unlockBtn.addEventListener('click', () => {
        auditTerm.classList.remove('stage-blur')
        lockOverlay.hidden = true
      })
    }
  }

  setupPreviewTabs()
  setupFeatureExplorer()
  setupCliTabs()
  setupVerifyTabs()
  hydrateLatestRelease()
})()
