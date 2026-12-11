'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { createIpcHost } = require('./ipc.cjs')

async function startMcpProcess(directory) {
  const processHandle = spawn(process.execPath, [join(__dirname, 'server.cjs')], {
    cwd: join(__dirname, '..'),
    env: { ...process.env, CUBERIZE_DATA_DIRECTORY: directory },
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  let buffer = ''
  const queue = []
  const waiters = []
  let stderr = ''
  processHandle.stdout.setEncoding('utf8')
  processHandle.stderr.setEncoding('utf8')
  processHandle.stdout.on('data', chunk => {
    buffer += chunk
    while (buffer.includes('\n')) {
      const index = buffer.indexOf('\n')
      const line = buffer.slice(0, index)
      buffer = buffer.slice(index + 1)
      if (!line) continue
      const value = JSON.parse(line)
      const waiter = waiters.shift()
      if (waiter) waiter(value)
      else queue.push(value)
    }
  })
  processHandle.stderr.on('data', chunk => { stderr += chunk })
  return {
    process: processHandle,
    get stderr() { return stderr },
    send(value) { processHandle.stdin.write(`${JSON.stringify(value)}\n`) },
    next() {
      if (queue.length) return Promise.resolve(queue.shift())
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(`Timed out waiting for MCP response. ${stderr}`)), 15000)
        waiters.push(value => { clearTimeout(timeout); resolve(value) })
        processHandle.once('error', error => { clearTimeout(timeout); reject(error) })
      })
    },
  }
}

test('live MCP stdio tool call reaches the running CubeRize IPC host and closes cleanly', async () => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'cuberize-mcp-live-'))
  const host = createIpcHost({
    dataDirectory,
    origin: 'http://127.0.0.1:34568',
    fetchImpl: async () => new Response(JSON.stringify({ status: 'ok', mode: 'local', capabilities: { assistant: true } }), { status: 200 }),
  })
  await host.start()
  const mcp = await startMcpProcess(dataDirectory)
  try {
    mcp.send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test-client', version: '1' } } })
    const initialized = await mcp.next()
    assert.equal(initialized.id, 1)
    assert.equal(initialized.result.serverInfo.name, 'cuberize-assistant')
    mcp.send({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} })
    mcp.send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'status', arguments: {} } })
    const called = await mcp.next()
    assert.equal(called.id, 2)
    assert.deepEqual(called.result.structuredContent, { status: 'ok', mode: 'local', capabilities: { assistant: true } })
    mcp.process.stdin.end()
    const exitCode = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('MCP process did not exit when stdin closed.')), 2500)
      mcp.process.once('close', code => { clearTimeout(timeout); resolve(code) })
    })
    assert.equal(exitCode, 0)
  } finally {
    if (mcp.process.exitCode === null) mcp.process.kill()
    await host.stop()
    await rm(dataDirectory, { recursive: true, force: true })
  }
})
