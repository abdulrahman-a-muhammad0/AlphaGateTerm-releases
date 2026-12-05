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
    linux: `AlphaGateTerm-1.0.0-linux-x86_64.AppImage`
  }
  let currentVerifyTab = detectOS() === 'mac' ? 'mac' : detectOS() === 'linux' ? 'linux' : 'win'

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

        activeFiles = { win: winAsset.name, mac: macAsset.name, linux: appImageAsset.name }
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
  }

  setupPreviewTabs()
  setupVerifyTabs()
  hydrateLatestRelease()
})()
