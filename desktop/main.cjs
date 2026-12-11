const { app, BrowserWindow, dialog, Menu, shell } = require('electron')
const { existsSync } = require('node:fs')
const { join } = require('node:path')
const { startBackend, backendEnvironment } = require('./backend.cjs')

const launchEnvironment = backendEnvironment(process.env, '.')
for (const key of Object.keys(process.env)) {
  if (key.startsWith('CUBERIZE_AI_') || ['GH_TOKEN', 'GITHUB_TOKEN', 'OPENAI_API_KEY'].includes(key)) delete process.env[key]
}

let backend
let mainWindow
let quitting = false
const smokeTest = process.argv.includes('--smoke-test')
const ownsInstance = app.requestSingleInstanceLock()

function openExternal(url) {
  try {
    if (['https:', 'http:'].includes(new URL(url).protocol)) void shell.openExternal(url)
  } catch { /* Ignore unsupported destinations. */ }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'CubeRize', width: 1440, height: 960, minWidth: 1000, minHeight: 680,
    show: false, backgroundColor: '#0c0d10',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url)
    return { action: 'deny' }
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
        document.body.innerText.includes('Create video') &&
        Boolean(document.querySelector('textarea')) &&
        [...document.querySelectorAll('button')].some(button => /Start creating|Make a video/.test(button.textContent))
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
  app.on('before-quit', () => { quitting = true; backend?.stop() })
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
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'CubeRize', submenu: [{ role: 'quit' }] },
      { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
    ]))
    await createWindow()
  }).catch(() => {
    // Never include exception strings: a library error could contain provider
    // credentials. Setup instructions are safe and remain actionable.
    if (smokeTest) process.stderr.write('CubeRize desktop startup failed. Check Python, server requirements, and the frontend build.\n')
    else dialog.showErrorBox('CubeRize could not start', 'Build the interface with npm run build and install server/requirements.txt into Python 3. Set CUBERIZE_PYTHON to that Python executable if it is not on PATH. See desktop/README.md.')
    backend?.stop()
    app.exit(1)
  })
}
