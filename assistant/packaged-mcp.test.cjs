'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { existsSync } = require('node:fs')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

const executable = join(
  resolve(process.env.CUBERIZE_PACKAGE_OUT || join(__dirname, '..', 'release')), `CubeRize-${process.platform}-${process.arch}`,
  process.platform === 'win32' ? 'CubeRize.exe' : 'CubeRize',
)

test('parallel packaged MCP sessions serve stdio without opening CubeRize or sharing caches', { skip: !existsSync(executable) }, async () => {
  await Promise.all([checkSession(), checkSession()])
})

async function checkSession() {
  const directory = await mkdtemp(join(tmpdir(), 'cuberize-packaged-mcp-'))
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    ['path', 'systemroot', 'windir', 'temp', 'tmp', 'appdata', 'localappdata', 'userprofile'].includes(key.toLowerCase()),
  ))
  environment.CUBERIZE_DATA_DIRECTORY = directory
  const child = spawn(executable, ['--mcp'], { env: environment, cwd: require('node:path').dirname(executable), stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
  let stdout = ''
  let stderr = ''
  const lines = []
  const waiters = []
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', chunk => {
    stdout += chunk
    while (stdout.includes('\n')) {
      const index = stdout.indexOf('\n')
      const line = stdout.slice(0, index)
      stdout = stdout.slice(index + 1)
      if (!line.trim()) continue
      const message = JSON.parse(line)
      const waiter = waiters.shift()
      if (waiter) waiter(message)
      else lines.push(message)
    }
  })
  child.stderr.on('data', chunk => { stderr += chunk })
  function nextMessage() {
    if (lines.length) return Promise.resolve(lines.shift())
    return new Promise((resolveMessage, reject) => {
      const timer = setTimeout(() => reject(new Error(`Packaged MCP did not respond. ${stderr}`)), 5000)
      waiters.push(message => { clearTimeout(timer); resolveMessage(message) })
      child.once('error', error => { clearTimeout(timer); reject(error) })
    })
  }
  try {
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'packaged-smoke-test', version: '1' } } })}\n`)
    assert.equal((await nextMessage()).result.serverInfo.name, 'cuberize-assistant')
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} })}\n`)
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'status', arguments: {} } })}\n`)
    const result = await nextMessage()
    assert.equal(result.id, 2)
    assert.equal(result.result.isError, true)
    assert.match(result.result.content[0].text, /Open CubeRize(?: and|,) leave it running/)
    child.stdin.end()
    const exitCode = await new Promise((resolveExit, reject) => {
      const timer = setTimeout(() => reject(new Error(`Packaged MCP process did not exit after stdin closed. ${stderr}`)), 5000)
      child.once('close', code => { clearTimeout(timer); resolveExit(code) })
    })
    assert.equal(exitCode, 0)
    assert.doesNotMatch(stderr, /Unable to (?:move|create) (?:the )?cache|Gpu Cache Creation failed/i)
  } finally {
    if (child.exitCode === null) child.kill()
    await rm(directory, { recursive: true, force: true })
  }
}
