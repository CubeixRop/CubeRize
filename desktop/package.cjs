const { mkdtemp, cp, writeFile, rm, mkdir } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join, resolve, sep, basename, dirname } = require('node:path')
const { packager } = require('@electron/packager')

async function build() {
  const root = resolve(__dirname, '..')
  const staging = await mkdtemp(join(tmpdir(), 'cuberize-desktop-'))
  try {
    const appDirectory = join(staging, 'app')
    const serverDirectory = join(staging, 'server')
    await mkdir(appDirectory)
    await mkdir(serverDirectory)
    await Promise.all([
      cp(join(__dirname, 'main.cjs'), join(appDirectory, 'main.cjs')),
      cp(join(__dirname, 'backend.cjs'), join(appDirectory, 'backend.cjs')),
      cp(join(root, 'server', 'app'), join(serverDirectory, 'app'), {
        recursive: true,
        filter: source => !source.split(sep).includes('__pycache__') &&
          !basename(source).startsWith('.env') && !/\.(pyc|db|sqlite3?|pem|key)$/i.test(source),
      }),
      cp(join(root, 'server', 'requirements.txt'), join(serverDirectory, 'requirements.txt')),
      cp(join(root, 'LICENSE'), join(appDirectory, 'LICENSE')),
      writeFile(join(appDirectory, 'package.json'), JSON.stringify({ name: 'cuberize', productName: 'CubeRize', version: '0.1.0', main: 'main.cjs' }, null, 2)),
    ])
    await packager({
      dir: appDirectory, out: join(root, 'release'), name: 'CubeRize',
      executableName: 'CubeRize', platform: process.platform, arch: process.arch,
      electronVersion: require('electron/package.json').version,
      asar: true, overwrite: true, extraResource: [serverDirectory],
    })
    process.stdout.write('CubeRize desktop package created in release/. Python 3 and server requirements remain prerequisites.\n')
  } finally {
    if (dirname(resolve(staging)) !== resolve(tmpdir()) || !basename(staging).startsWith('cuberize-desktop-')) {
      throw new Error('Unexpected desktop staging path; cleanup was skipped.')
    }
    await rm(staging, { recursive: true, force: true })
  }
}
void build().catch(() => { process.stderr.write('Desktop packaging failed. Confirm the frontend was built and desktop dependencies are installed.\n'); process.exitCode = 1 })
