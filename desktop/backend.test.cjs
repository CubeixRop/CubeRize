const test = require('node:test')
const assert = require('node:assert/strict')
const { createServer } = require('node:http')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs')
const { delimiter } = require('node:path')
const { backendEnvironment, availablePort, waitForBackend, pythonCommand, backendCommand } = require('./backend.cjs')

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

test('packaged service is preferred without consulting external Python', () => {
  const directory = mkdtempSync(join(tmpdir(), 'cuberize-runtime-selection-'))
  try {
    const expected = join(directory, 'runtime', process.platform === 'win32' ? 'CubeRizeService.exe' : 'CubeRizeService')
    mkdirSync(join(directory, 'runtime'))
    writeFileSync(expected, '')
    assert.deepEqual(backendCommand(directory, { CUBERIZE_PYTHON: 'not-installed-python' }), { command: expected, prefix: [], frozen: true })
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('source service retains the explicit Python fallback', () => {
  assert.deepEqual(backendCommand('no-frozen-runtime', { CUBERIZE_PYTHON: 'source python.exe' }), { command: 'source python.exe', prefix: [], frozen: false })
})

test('private media tools precede PATH without duplicate Windows path keys', () => {
  const result = backendEnvironment({ Path: 'system-tools', GH_TOKEN: 'removed' }, 'app-data', 'private-tools')
  assert.equal(result.Path, `private-tools${delimiter}system-tools`)
  assert.equal(result.PATH, undefined)
  assert.equal(result.GH_TOKEN, undefined)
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
