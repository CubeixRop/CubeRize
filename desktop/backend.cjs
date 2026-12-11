const { existsSync, mkdirSync } = require('node:fs')
const { createServer } = require('node:net')
const { join } = require('node:path')
const { spawn, spawnSync } = require('node:child_process')

const SYSTEM_ENVIRONMENT = new Set([
  'path', 'systemroot', 'windir', 'temp', 'tmp', 'userprofile', 'appdata',
  'localappdata', 'programfiles', 'programfiles(x86)', 'comspec', 'lang',
  'lc_all', 'lc_ctype', 'home', 'virtual_env', 'pythonutf8',
])

function backendEnvironment(source, dataDirectory) {
  // Only the backend receives provider credentials. Neither the renderer nor
  // configuration files get a copy of the process environment.
  const environment = Object.fromEntries(Object.entries(source).filter(([key]) =>
    SYSTEM_ENVIRONMENT.has(key.toLowerCase()) || key.startsWith('CUBERIZE_'),
  ))
  environment.CUBERIZE_DB_PATH = join(dataDirectory, 'cuberize.db')
  environment.CUBERIZE_MEDIA_ROOT = join(dataDirectory, 'media')
  environment.PYTHONUNBUFFERED = '1'
  return environment
}

function pythonCommand(serverDirectory, environment = process.env) {
  if (environment.CUBERIZE_PYTHON) return { command: environment.CUBERIZE_PYTHON, prefix: [] }
  const candidates = process.platform === 'win32'
    ? [join(serverDirectory, '.venv', 'Scripts', 'python.exe'), join(serverDirectory, '..', '.venv', 'Scripts', 'python.exe')]
    : [join(serverDirectory, '.venv', 'bin', 'python'), join(serverDirectory, '..', '.venv', 'bin', 'python')]
  const virtualPython = candidates.find(candidate => existsSync(candidate))
  if (virtualPython) return { command: virtualPython, prefix: [] }
  const commands = process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python']
  for (const command of commands) {
    const result = spawnSync(command, ['--version'], { stdio: 'ignore', windowsHide: true })
    if (!result.error && result.status === 0) return { command, prefix: command === 'py' ? ['-3'] : [] }
  }
  throw new Error('Python 3 is required. Install the server requirements and set CUBERIZE_PYTHON to its executable if needed.')
}

async function availablePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port
      server.close(error => error ? reject(error) : resolve(port))
    })
  })
}

async function waitForBackend(origin, child, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode) throw new Error('The local video service stopped before it was ready. Check Python and server/requirements.txt.')
    try {
      const response = await fetch(`${origin}/api/health`, { signal: AbortSignal.timeout(1000) })
      const health = response.ok ? await response.json() : null
      if (health?.status === 'ok' && health.mode === 'local') return health
    } catch { /* The service is still starting; never surface provider data in logs. */ }
    await new Promise(resolve => setTimeout(resolve, 150))
  }
  throw new Error('The local video service did not start in time. Check Python and server/requirements.txt, then reopen CubeRize.')
}

async function startBackend({ serverDirectory, dataDirectory, environment = process.env }) {
  mkdirSync(dataDirectory, { recursive: true })
  const port = await availablePort()
  const origin = `http://127.0.0.1:${port}`
  const python = pythonCommand(serverDirectory, environment)
  const child = spawn(python.command, [
    ...python.prefix, '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1',
    '--port', String(port), '--no-access-log', '--log-level', 'warning',
  ], {
    cwd: serverDirectory,
    env: backendEnvironment(environment, dataDirectory),
    stdio: 'ignore',
    windowsHide: true,
  })
  const stop = () => {
    if (!child.pid || child.exitCode !== null || child.signalCode) return
    if (process.platform === 'win32') {
      // This is the exact child process tree created above, including FFmpeg.
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
    } else child.kill('SIGTERM')
  }
  try {
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve)
      child.once('error', () => reject(new Error('The Python service could not be launched. Check CUBERIZE_PYTHON.')))
    })
    const health = await waitForBackend(origin, child)
    return { origin, child, health, stop }
  } catch (error) {
    stop()
    throw error
  }
}

module.exports = { backendEnvironment, pythonCommand, availablePort, waitForBackend, startBackend }
