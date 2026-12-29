const { mkdtemp, cp, writeFile, rm, mkdir } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve, sep, basename, dirname } = require('node:path')
const { readFile } = require('node:fs/promises')
const { packager } = require('@electron/packager')
const { buildRuntime } = require('./runtime.cjs')

async function build() {
  const root = resolve(__dirname, '..')
  const outputDirectory = resolve(process.env.CUBERIZE_PACKAGE_OUT || join(root, 'release'))
  const staging = await mkdtemp(join(tmpdir(), 'cuberize-desktop-'))
  try {
    const appDirectory = join(staging, 'app')
    const serverDirectory = join(staging, 'server')
    await mkdir(appDirectory)
    await mkdir(serverDirectory)
    await Promise.all([
      cp(join(__dirname, 'main.cjs'), join(appDirectory, 'main.cjs')),
      cp(join(__dirname, 'backend.cjs'), join(appDirectory, 'backend.cjs')),
      cp(join(__dirname, 'window-shortcuts.cjs'), join(appDirectory, 'window-shortcuts.cjs')),
      cp(join(root, 'assistant'), join(appDirectory, 'assistant'), {
        recursive: true,
        filter: source => !source.endsWith('.test.cjs'),
      }),
      cp(join(root, 'server', 'app'), join(serverDirectory, 'app'), {
        recursive: true,
        filter: source => !source.split(sep).includes('__pycache__') &&
          !basename(source).startsWith('.env') && !/\.(pyc|db|sqlite3?|pem|key)$/i.test(source),
      }),
      cp(join(root, 'server', 'requirements.txt'), join(serverDirectory, 'requirements.txt')),
      cp(join(root, 'LICENSE'), join(appDirectory, 'LICENSE')),
      writeFile(join(appDirectory, 'package.json'), JSON.stringify({
        name: 'cuberize', productName: 'CubeRize', version: require('../package.json').version, main: 'main.cjs',
        dependencies: { '@modelcontextprotocol/sdk': '1.32.2', zod: '4.6.7' },
      }, null, 2)),
    ])
    await copyRuntimeDependencies(root, appDirectory)
    await buildRuntime(root, serverDirectory)
    const outputs = await packager({
      dir: appDirectory, out: outputDirectory, name: 'CubeRize',
      executableName: 'CubeRize', platform: process.platform, arch: process.arch,
      electronVersion: require('electron/package.json').version,
      asar: true, overwrite: true, extraResource: [serverDirectory],
    })
    for (const output of outputs) {
      await cp(join(__dirname, 'WINDOWS-README.txt'), join(output, 'README.txt'))
      const licenses = join(output, 'third-party-notices')
      await mkdir(licenses, { recursive: true })
      for (const [name, file] of [['react', 'LICENSE'], ['react-dom', 'LICENSE'], ['@fontsource/inter', 'LICENSE'], ['lucide-react', 'LICENSE']]) {
        await cp(join(root, 'node_modules', ...name.split('/'), file), join(licenses, `${name.replaceAll('/', '-')}.txt`))
      }
    }
    process.stdout.write(`CubeRize desktop package created in ${outputDirectory} with its Rust engine, Python service and FFmpeg tools.\n`)
  } finally {
    if (dirname(resolve(staging)) !== resolve(tmpdir()) || !basename(staging).startsWith('cuberize-desktop-')) {
      throw new Error('Unexpected desktop staging path; cleanup was skipped.')
    }
    await rm(staging, { recursive: true, force: true })
  }
}

async function copyRuntimeDependencies(root, appDirectory) {
  const selected = new Set()
  const visit = async name => {
    if (selected.has(name)) return
    selected.add(name)
    const packagePath = join(root, 'node_modules', ...name.split('/'), 'package.json')
    const packageJson = JSON.parse(await readFile(packagePath, 'utf8'))
    for (const dependency of Object.keys({ ...(packageJson.dependencies || {}), ...(packageJson.optionalDependencies || {}) })) await visit(dependency)
  }
  await visit('@modelcontextprotocol/sdk')
  await visit('zod')
  for (const name of selected) {
    const source = join(root, 'node_modules', ...name.split('/'))
    const destination = join(appDirectory, 'node_modules', ...name.split('/'))
    await mkdir(dirname(destination), { recursive: true })
    await cp(source, destination, { recursive: true, filter: item => !item.includes(`${sep}.bin${sep}`) && !item.endsWith(`${sep}.bin`) })
  }
}
void build().catch(error => { process.stderr.write(`Desktop packaging failed: ${error.message}\n`); process.exitCode = 1 })
