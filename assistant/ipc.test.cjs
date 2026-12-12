'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtemp, rm } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { createConnection } = require('node:net')
const { createIpcHost, createIpcClient, operationFor, requestBackend } = require('./ipc.cjs')

test('allowlist only emits task-shaped loopback requests', () => {
  assert.deepEqual(operationFor('get_run', { runId: 'run_1' }), { method: 'GET', path: '/api/runs/run_1' })
  assert.throws(() => operationFor('fetch_url', { url: 'https://example.test' }), /not available/)
  assert.throws(() => operationFor('get_run', { runId: '../secrets' }), /Invalid arguments/)
  assert.throws(() => operationFor('get_run', {}), /Invalid arguments/)
  assert.throws(() => operationFor('status', { url: 'https://example.test' }), /Invalid arguments/)
  assert.deepEqual(operationFor('start_video', { title: 'T', styleId: 's', prompt: 'P', videoFormat: 'short' }).body.agent_mode, 'assistant')
})

test('IPC host proxies authorized requests and filters legacy styles', async () => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'cuberize-assistant-test-'))
  const calls = []
  const fetchImpl = async (url, options) => {
    calls.push({ url, options })
    return new Response(JSON.stringify([
      { id: 'style-zach-d-films', version: 1 },
      { id: 'custom-style', version: 1 },
    ]), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  const host = createIpcHost({ dataDirectory, origin: 'http://127.0.0.1:34567', fetchImpl })
  await host.start()
  try {
    const client = createIpcClient({ dataDirectory })
    assert.deepEqual(await client.request('list_styles'), [{ id: 'custom-style', version: 1 }])
    assert.equal(calls[0].url, 'http://127.0.0.1:34567/api/styles')
    assert.equal(calls[0].options.headers['X-Actor-Id'], 'local-user')
  } finally {
    await host.stop()
    await rm(dataDirectory, { recursive: true, force: true })
  }
})

test('IPC returns actionable closed-app error', async () => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'cuberize-assistant-closed-'))
  try {
    await assert.rejects(createIpcClient({ dataDirectory }).request('status'), /CubeRize is not open/)
  } finally { await rm(dataDirectory, { recursive: true, force: true }) }
})

test('IPC shutdown disconnects an established incomplete request', async () => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'cuberize-assistant-shutdown-'))
  const host = createIpcHost({
    dataDirectory, origin: 'http://127.0.0.1:34567',
    fetchImpl: async () => Response.json({ status: 'ok' }),
  })
  let socket, stopping, timeout
  try {
    await host.start()
    socket = createConnection(host.endpoint)
    await new Promise((resolve, reject) => {
      socket.once('connect', resolve)
      socket.once('error', reject)
    })
    socket.on('error', () => { /* Shutdown may reset the interrupted connection. */ })
    socket.write('{')
    // A second client completes a round trip while the first remains open.
    // This avoids racing shutdown against the server accepting the first pipe.
    assert.deepEqual(await createIpcClient({ dataDirectory }).request('status'), { status: 'ok' })
    const closed = new Promise(resolve => socket.once('close', resolve))
    stopping = host.stop()
    await Promise.race([
      Promise.all([stopping, closed]),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('IPC shutdown waited for an incomplete client request.')), 1000) }),
    ])
    assert.equal(socket.destroyed, true)
  } finally {
    clearTimeout(timeout)
    socket?.destroy()
    if (stopping) await stopping
    else await host.stop()
    await rm(dataDirectory, { recursive: true, force: true })
  }
})

test('backend helper refuses non-loopback origins', async () => {
  await assert.rejects(requestBackend('https://example.test', 'status', {}), /loopback/)
})
