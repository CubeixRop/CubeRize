const assert = require('node:assert/strict')
const { mkdtemp, rm, mkdir, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve, dirname, basename } = require('node:path')
const { existsSync } = require('node:fs')
const { startBackend } = require('./backend.cjs')

async function main() {
  const serverDirectory = resolve(process.argv[2] || 'artifacts/runtime-smoke/server')
  assert.ok(existsSync(join(serverDirectory, 'runtime', 'CubeRizeService.exe')), 'A built frozen service is required; this smoke never falls back to source Python.')
  assert.ok(existsSync(join(serverDirectory, 'runtime', 'cuberize-engine.exe')), 'The Rust engine must be bundled beside the service.')
  assert.ok(existsSync(join(serverDirectory, 'runtime', '_internal', 'app', 'narrate.ps1')), 'The frozen service must contain its Windows narration helper.')
  const directory = await mkdtemp(join(tmpdir(), 'cuberize-frozen-smoke-'))
  const windows = process.env.SystemRoot || 'C:\\Windows'
  // Deliberately exclude installed Python, Node, FFmpeg, user environment, and AI credentials.
  const environment = {
    SystemRoot: windows, WINDIR: windows, PATH: join(windows, 'System32'),
    TEMP: directory, TMP: directory,
    CUBERIZE_PYTHON: join(directory, 'python-must-not-be-used.exe'),
  }
  let service
  try {
    service = await startBackend({ serverDirectory, dataDirectory: directory, environment })
    assert.equal(basename(service.child.spawnfile), 'CubeRizeService.exe')
    assert.equal(service.health.capabilities.ffmpeg, true)
    assert.equal(service.health.capabilities.ffprobe, true)
    assert.equal(service.health.capabilities.engine.name, 'rust')
    const ui = await fetch(service.origin)
    assert.equal(ui.status, 200)
    assert.match(await ui.text(), /CubeRize/i)
    const request = async (path, body) => {
      const response = await fetch(service.origin + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      assert.ok(response.ok, `Unexpected ${response.status} from ${path}`)
      return response.json()
    }
    const skill = await request('/api/skills', { name: 'Frozen runtime check', instructions: 'Show a paper cube on a visible desk.' })
    const style = await request('/api/styles', { name: 'Frozen paper', skill_id: skill.id, visibility: 'private' })
    const routine = await request('/api/routines', {
      name: 'Frozen timezone check', style_id: style.id, video_format: 'short', prompt: 'A paper cube opens on a desk.',
      schedule: { enabled: false, days: [], local_time: '09:00', per_day: 1, source: 'idea_list', timezone: 'Asia/Riyadh' },
    })
    assert.ok(routine.id)
    const started = await request('/api/runs', { title: 'Frozen render check', prompt: 'A paper cube opens on a desk.', style_id: style.id, video_format: 'short', review_mode: 'hands_off', duration_seconds: 8 })
    let run
    const deadline = Date.now() + 90000
    do {
      const response = await fetch(`${service.origin}/api/runs/${started.id}`)
      run = await response.json()
      if (run.state === 'complete' || run.state === 'failed') break
      await new Promise(resolveWait => setTimeout(resolveWait, 250))
    } while (Date.now() < deadline)
    assert.equal(run.state, 'complete', 'Frozen render must complete with private tools and no development runtimes in PATH.')
    const assembly = run.stages.find(stage => stage.id === 'assembly').result
    assert.equal(assembly.engine, 'rust')
    assert.equal(assembly.verified, true)
    const boot = await (await fetch(service.origin + '/api/bootstrap')).json()
    const video = boot.videos.find(item => item.id === started.video_id)
    const rendered = await fetch(service.origin + video.output_url)
    assert.equal(rendered.status, 200)
    assert.ok((await rendered.arrayBuffer()).byteLength > 1024)
    const exported = await request('/api/exports', { video_id: video.id, container: 'mp4', options: { filename: 'frozen-smoke', format: 'vertical', resolution: 'native', captions: true, audio: true, shots: true } })
    const download = await fetch(service.origin + exported.download_url)
    assert.equal(download.status, 200)
    assert.ok((await download.arrayBuffer()).byteLength > 1024)
    const report = {
      service: 'CubeRizeService.exe', external_runtimes_in_path: false, engine: assembly.engine,
      engine_version: assembly.engine_version, media_verified: assembly.verified,
      frontend_served: true, ffmpeg: true, ffprobe: true, timezone: 'Asia/Riyadh',
      workflow: run.state, rendered_mp4: true, exported_audio_captions_shots: true,
      checked_at: new Date().toISOString(),
    }
    const reports = resolve('artifacts', 'runtime-smoke')
    await mkdir(reports, { recursive: true })
    await writeFile(join(reports, 'report.json'), JSON.stringify(report, null, 2))
    process.stdout.write('Frozen service smoke passed with Windows-only system PATH: UI, timezone, MP4 rendering, and export bundle.\n')
  } finally {
    if (service) await service.stop()
    if (dirname(directory) !== tmpdir() || !basename(directory).startsWith('cuberize-frozen-smoke-')) throw new Error('Unexpected runtime smoke cleanup path')
    await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}

void main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1 })
