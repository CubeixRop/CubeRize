const requestedMcp = process.argv.includes('--mcp')
const runningInElectron = Boolean(process.versions.electron)
const mcpMode = requestedMcp
if (mcpMode) {
  const path = require('node:path')
  const assistantPath = require('node:fs').existsSync(path.join(__dirname, 'assistant', 'server.cjs'))
    ? path.join(__dirname, 'assistant', 'server.cjs') : path.join(__dirname, '..', 'assistant', 'server.cjs')
  if (runningInElectron) {
    const { app } = require('electron')
    const { mkdtempSync } = require('node:fs')
    const { tmpdir } = require('node:os')
    // The stdio launcher must not share Chromium caches with the desktop app
    // or another assistant session while its Node-only child handles MCP.
    app.setPath('userData', mkdtempSync(path.join(tmpdir(), 'cuberize-mcp-launcher-')))
    app.disableHardwareAcceleration()
    const { spawn } = require('node:child_process')
    const child = spawn(process.execPath, [assistantPath], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      stdio: 'inherit',
      windowsHide: true,
    })
    child.once('error', () => {
      process.stderr.write('CubeRize could not start its MCP process. Reinstall or reopen CubeRize and retry.\n')
      process.exit(1)
    })
    child.once('close', code => process.exit(code ?? 1))
  } else {
    void require(assistantPath).main().catch(error => {
      process.stderr.write(`${error instanceof Error ? error.message : 'CubeRize assistant server failed.'}\n`)
      process.exitCode = 1
    })
  }
} else {
const { app, BrowserWindow, dialog, Menu, shell } = require('electron')
const { existsSync, mkdtempSync } = require('node:fs')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const { startBackend, backendEnvironment } = require('./backend.cjs')
const { handleWindowKey } = require('./window-shortcuts.cjs')

const launchEnvironment = backendEnvironment(process.env, '.')
for (const key of Object.keys(process.env)) {
  if (key.startsWith('CUBERIZE_AI_') || ['GH_TOKEN', 'GITHUB_TOKEN', 'OPENAI_API_KEY'].includes(key)) delete process.env[key]
}

let backend
let mainWindow
let quitting = false
const smokeTest = process.argv.includes('--smoke-test')
// A smoke launch must neither activate the user's instance nor recover their
// persisted runs/schedules. APPDATA alone does not isolate Electron on Windows.
if (smokeTest) app.setPath('userData', mkdtempSync(join(tmpdir(), 'cuberize-native-smoke-')))
const ownsInstance = app.requestSingleInstanceLock()

function openExternal(url) {
  try {
    if (['https:', 'http:'].includes(new URL(url).protocol)) void shell.openExternal(url)
  } catch { /* Ignore unsupported destinations. */ }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'CubeRize', width: 1440, height: 960, minWidth: 760, minHeight: 560,
    show: false, backgroundColor: '#000000',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#000000', symbolColor: '#e6e8eb', height: 32 },
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('before-input-event', (event, input) => {
    handleWindowKey(mainWindow, event, input)
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== backend.origin) { event.preventDefault(); openExternal(url) }
  })
  mainWindow.on('closed', () => { mainWindow = null })
  await mainWindow.loadURL(backend.origin)
  if (smokeTest) {
    let hasApp = false
    for (let attempt = 0; attempt < 100 && !hasApp; attempt += 1) {
      hasApp = await mainWindow.webContents.executeJavaScript(`
        document.title.toLowerCase().includes('cuberize') &&
        [...document.querySelectorAll('.nav-button')].some(item => item.getAttribute('aria-label') === 'Home') &&
        Boolean(document.querySelector('textarea')) &&
        Boolean(document.querySelector('button[aria-label="Make a video"]')) &&
        getComputedStyle(document.querySelector('.window-drag-region')).webkitAppRegion === 'drag'
      `)
      if (!hasApp) await new Promise(resolve => setTimeout(resolve, 100))
    }
    if (!hasApp) throw new Error('The desktop window did not render the CubeRize interface.')
    process.stdout.write('CubeRize desktop smoke test passed.\n')
    app.quit()
  } else mainWindow.show()
}

if (!ownsInstance) app.quit()
else {
  app.setName('CubeRize')
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })
  app.on('before-quit', event => {
    event.preventDefault()
    if (quitting) return
    quitting = true
    // Keep Electron's event loop alive until the named pipe closes and the
    // private service tree stops. Quitting first strands those open handles.
    void Promise.resolve(backend?.stop()).then(() => app.exit(0), () => app.exit(1))
  })
  process.on('SIGINT', () => app.quit())
  process.on('SIGTERM', () => app.quit())
  app.on('window-all-closed', () => app.quit())
  app.on('activate', () => { if (!mainWindow && backend && !quitting) void createWindow() })
  void app.whenReady().then(async () => {
    const serverDirectory = app.isPackaged ? join(process.resourcesPath, 'server') : join(__dirname, '..', 'server')
    if (!existsSync(join(serverDirectory, 'app', 'static', 'index.html'))) {
      throw new Error('The app interface has not been built. Run npm run build, then start CubeRize again.')
    }
    backend = await startBackend({ serverDirectory, dataDirectory: app.getPath('userData'), environment: launchEnvironment })
    backend.child.once('exit', () => {
      if (quitting) return
      if (!smokeTest) dialog.showErrorBox('CubeRize service stopped', 'The local video service stopped. Reopen CubeRize to restart it.')
      app.exit(1)
    })
    Menu.setApplicationMenu(null)
    await createWindow()
  }).catch(async () => {
    // Never include exception strings: a library error could contain provider
    // credentials. Setup instructions are safe and remain actionable.
    if (smokeTest) process.stderr.write('CubeRize desktop startup failed. Check Python, server requirements, and the frontend build.\n')
    else dialog.showErrorBox('CubeRize could not start', app.isPackaged
      ? 'Extract the complete CubeRize Windows archive to a writable folder and reopen CubeRize.exe. Keep the resources folder beside it. If the service still cannot start, download and extract a fresh copy.'
      : 'Build the interface with npm run build and install server/requirements.txt into Python 3. Set CUBERIZE_PYTHON to that Python executable if it is not on PATH. See desktop/README.md.')
    quitting = true
    try { await backend?.stop() } finally { app.exit(1) }
  })
}
}
