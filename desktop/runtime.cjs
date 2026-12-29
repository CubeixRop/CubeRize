const { spawn } = require('node:child_process')
const { cp, mkdir, readFile, writeFile } = require('node:fs/promises')
const { existsSync } = require('node:fs')
const { join, resolve, dirname, basename } = require('node:path')
const { createHash } = require('node:crypto')
const { backendEnvironment } = require('./backend.cjs')
const { packageEngine } = require('./engine.cjs')

function run(command, args, options = {}) {
  return new Promise((resolveResult, reject) => {
    const child = spawn(command, args, { windowsHide: true, stdio: 'inherit', ...options })
    child.once('error', () => reject(new Error(`Cannot start build tool ${basename(command)}`)))
    child.once('close', code => code === 0 ? resolveResult() : reject(new Error(`Build tool ${basename(command)} exited with ${code}`)))
  })
}

function capture(command, args, options = {}) {
  return new Promise((resolveResult, reject) => {
    const child = spawn(command, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], ...options })
    let output = ''
    child.stdout.on('data', chunk => { output += chunk.toString(); if (output.length > 1000000) child.kill() })
    child.once('error', () => reject(new Error(`Cannot inspect build tool ${basename(command)}`)))
    child.once('close', code => code === 0 ? resolveResult(output) : reject(new Error(`Cannot inspect build tool ${basename(command)}`)))
  })
}

async function buildRuntime(root, serverDirectory) {
  if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('Bundled runtime packaging currently supports Windows x64 only.')
  const buildRoot = join(root, 'artifacts', 'desktop-runtime-build')
  const python = join(buildRoot, '.venv', 'Scripts', 'python.exe')
  await mkdir(buildRoot, { recursive: true })
  // Provider credentials and unrelated user secrets are not passed to build tools.
  const environment = backendEnvironment(process.env, buildRoot)
  for (const key of Object.keys(environment)) if (key.startsWith('CUBERIZE_')) delete environment[key]
  environment.PYINSTALLER_CONFIG_DIR = join(buildRoot, 'pyinstaller-cache')
  if (!existsSync(python)) await run('uv', ['venv', '--python', '3.12', join(buildRoot, '.venv')], { env: environment })
  await run('uv', ['pip', 'sync', '--python', python, '--require-hashes', join(__dirname, 'runtime-requirements.txt')], { env: environment })
  const dist = join(buildRoot, 'dist')
  await run(python, ['-m', 'PyInstaller', '--noconfirm', '--clean', '--onedir', '--console',
    '--name', 'CubeRizeService', '--distpath', dist, '--workpath', join(buildRoot, 'work'),
    '--specpath', buildRoot, '--paths', join(root, 'server'),
    '--add-data', `${join(root, 'server', 'app', 'static')}:app/static`,
    '--add-data', `${join(root, 'server', 'app', 'narrate.ps1')}:app`,
    '--collect-submodules', 'uvicorn', '--collect-data', 'tzdata', join(__dirname, 'service.py'),
  ], { cwd: root, env: environment })
  await cp(join(dist, 'CubeRizeService'), join(serverDirectory, 'runtime'), { recursive: true })
  await packageEngine(serverDirectory)
  const notices = join(serverDirectory, 'notices', 'python')
  await run(python, [join(__dirname, 'runtime-notices.py'), notices], { env: environment })
  await cp(join(__dirname, 'RUNTIME-NOTICES.md'), join(serverDirectory, 'notices', 'RUNTIME-NOTICES.md'))
  await copyMediaTools(serverDirectory, environment)
  return join(serverDirectory, 'runtime', 'CubeRizeService.exe')
}

async function copyMediaTools(serverDirectory, environment) {
  if (process.env.CUBERIZE_FFMPEG_DIRECTORY) {
    const supplied = resolve(process.env.CUBERIZE_FFMPEG_DIRECTORY)
    const noticesSource = join(supplied, 'notices')
    const required = ['ffmpeg.exe', 'ffprobe.exe', 'notices/LICENSE', 'notices/provenance.json', 'notices/SOURCE-MANIFEST.json']
    if (!required.every(item => existsSync(join(supplied, item)))) throw new Error('The supplied FFmpeg directory needs both tools and notices/LICENSE, provenance.json, SOURCE-MANIFEST.json.')
    const ffmpeg = join(supplied, 'ffmpeg.exe')
    const ffprobe = join(supplied, 'ffprobe.exe')
    const version = await capture(ffmpeg, ['-version'], { env: environment })
    const probe = await capture(ffprobe, ['-version'], { env: environment })
    if (version.includes('--enable-nonfree') || !version.includes('--enable-libx264')) throw new Error('Supplied FFmpeg must support libx264 and must not be a nonfree build.')
    if (version.match(/^ffmpeg version (\S+)/)?.[1] !== probe.match(/^ffprobe version (\S+)/)?.[1]) throw new Error('Supplied FFmpeg and ffprobe versions differ.')
    JSON.parse(await readFile(join(noticesSource, 'SOURCE-MANIFEST.json'), 'utf8'))
    JSON.parse(await readFile(join(noticesSource, 'provenance.json'), 'utf8'))
    const tools = join(serverDirectory, 'tools')
    const notices = join(serverDirectory, 'notices', 'ffmpeg')
    await mkdir(tools, { recursive: true })
    await cp(noticesSource, notices, { recursive: true })
    await Promise.all([cp(ffmpeg, join(tools, 'ffmpeg.exe')), cp(ffprobe, join(tools, 'ffprobe.exe')), writeFile(join(notices, 'build-configuration.txt'), version)])
    const hashes = {}
    for (const file of [ffmpeg, ffprobe]) hashes[basename(file)] = createHash('sha256').update(await readFile(file)).digest('hex')
    await writeFile(join(notices, 'packaged-binary-hashes.json'), JSON.stringify(hashes, null, 2))
    return { tools, notices }
  }
  const configured = process.env.CUBERIZE_FFMPEG_ROOT
  let mediaRoot = configured ? resolve(configured) : null
  if (!mediaRoot) {
    // where.exe is a system tool; never execute a shell to resolve a user path.
    const windows = process.env.SystemRoot || process.env.SYSTEMROOT || 'C:\\Windows'
    const found = await capture(join(windows, 'System32', 'where.exe'), ['ffmpeg.exe'], { env: environment })
    const executable = found.split(/\r?\n/).find(item => item.trim())?.trim()
    if (!executable) throw new Error('Install an FFmpeg distribution or set CUBERIZE_FFMPEG_ROOT for packaging.')
    mediaRoot = dirname(dirname(executable))
  }
  const ffmpeg = join(mediaRoot, 'bin', 'ffmpeg.exe')
  const ffprobe = join(mediaRoot, 'bin', 'ffprobe.exe')
  const license = join(mediaRoot, 'LICENSE')
  const readme = join(mediaRoot, 'README.txt')
  if (![ffmpeg, ffprobe, license, readme].every(existsSync)) throw new Error('FFmpeg package needs bin/ffmpeg.exe, bin/ffprobe.exe, LICENSE, and README.txt with source provenance.')
  const version = await capture(ffmpeg, ['-version'], { env: environment })
  const probeVersion = await capture(ffprobe, ['-version'], { env: environment })
  const upstream = await readFile(readme, 'utf8')
  if (version.includes('--enable-nonfree')) throw new Error('Nonfree FFmpeg builds cannot be redistributed in this package.')
  if (!version.includes('--enable-libx264')) throw new Error('The renderer requires an FFmpeg build with libx264.')
  if (version.match(/^ffmpeg version (\S+)/)?.[1] !== probeVersion.match(/^ffprobe version (\S+)/)?.[1]) throw new Error('FFmpeg and ffprobe must come from the same distribution.')
  const source = upstream.match(/^Source Code:\s*(https:\/\/\S+)/m)?.[1]
  if (!source) throw new Error('The FFmpeg distribution README must identify its matching source code.')
  const tools = join(serverDirectory, 'tools')
  const notices = join(serverDirectory, 'notices', 'ffmpeg')
  await mkdir(tools, { recursive: true })
  await mkdir(notices, { recursive: true })
  await Promise.all([
    cp(ffmpeg, join(tools, 'ffmpeg.exe')), cp(ffprobe, join(tools, 'ffprobe.exe')),
    cp(license, join(notices, 'LICENSE')), cp(readme, join(notices, 'UPSTREAM-README.txt')),
    writeFile(join(notices, 'build-configuration.txt'), version),
  ])
  const hashes = {}
  for (const file of [ffmpeg, ffprobe]) hashes[basename(file)] = createHash('sha256').update(await readFile(file)).digest('hex')
  await writeFile(join(notices, 'provenance.json'), JSON.stringify({
    distribution: version.split('\n')[0].trim(), source, hashes,
    upstream_builds: 'https://www.gyan.dev/ffmpeg/builds/',
    license: version.includes('--enable-version3') ? 'GPL-3.0-or-later' : 'GPL-2.0-or-later',
  }, null, 2))
  return { tools, notices }
}

module.exports = { buildRuntime, copyMediaTools, run, capture }
