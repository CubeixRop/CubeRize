const test = require('node:test')
const assert = require('node:assert/strict')
const { createServer } = require('node:http')
const { join } = require('node:path')
const { backendEnvironment, availablePort, waitForBackend, pythonCommand } = require('./backend.cjs')

test('backend receives AI configuration in memory, with unrelated credentials removed', () => {
  const result = backendEnvironment({
    PATH: 'tools', SystemRoot: 'Windows', CUBERIZE_AI_BASE_URL: 'https://example.test/v1',
    CUBERIZE_AI_MODEL: 'test-model', CUBERIZE_AI_API_KEY: 'test-only-secret',
    GH_TOKEN: 'unrelated-test-secret', GITHUB_TOKEN: 'another-test-secret',
    SOME_OTHER_API_KEY: 'other-test-secret', ELECTRON_RUN_AS_NODE: '1',
  }, 'app-data')
  assert.equal(result.CUBERIZE_AI_API_KEY, 'test-only-secret')
  assert.equal(result.CUBERIZE_AI_BASE_URL, 'https://example.test/v1')
  assert.equal(result.CUBERIZE_AI_MODEL, 'test-model')
  assert.equal(result.GH_TOKEN, undefined)
  assert.equal(result.GITHUB_TOKEN, undefined)
  assert.equal(result.SOME_OTHER_API_KEY, undefined)
  assert.equal(result.ELECTRON_RUN_AS_NODE, undefined)
  assert.equal(result.CUBERIZE_DB_PATH, join('app-data', 'cuberize.db'))
  assert.equal(result.CUBERIZE_MEDIA_ROOT, join('app-data', 'media'))
})

test('custom Python executable is used as a path without shell interpolation', () => {
  assert.deepEqual(pythonCommand('.', { CUBERIZE_PYTHON: 'custom python.exe' }), { command: 'custom python.exe', prefix: [] })
})

test('backend startup waits for CubeRize health on a loopback port', async () => {
  const port = await availablePort()
  const server = createServer((request, response) => {
    assert.equal(request.url, '/api/health')
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify({ status: 'ok', mode: 'local' }))
  })
  await new Promise(resolve => server.listen(port, '127.0.0.1', resolve))
  try {
    assert.equal((await waitForBackend(`http://127.0.0.1:${port}`, { exitCode: null }, 2000)).mode, 'local')
  } finally { await new Promise(resolve => server.close(resolve)) }
})

test('backend startup reports a stopped child without returning its environment', async () => {
  await assert.rejects(waitForBackend('http://127.0.0.1:1', { exitCode: 1 }, 100), /stopped before it was ready/)
})
