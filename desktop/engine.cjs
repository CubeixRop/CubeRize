const { execFileSync } = require('node:child_process')
const { existsSync } = require('node:fs')
const { cp, mkdir, readdir, writeFile } = require('node:fs/promises')
const { join, resolve, dirname } = require('node:path')

const root = resolve(__dirname, '..', 'engine')
const binary = join(root, 'target', 'release', process.platform === 'win32' ? 'cuberize-engine.exe' : 'cuberize-engine')

// A Windows machine can have rustup's MSVC default without the C++ build
// tools. Prefer an already installed GNU toolchain there. Respect overrides.
function toolchain() {
  if (process.platform !== 'win32' || process.arch !== 'x64' || process.env.RUSTUP_TOOLCHAIN || process.env.LIB || process.env.CARGO_TARGET_X86_64_PC_WINDOWS_MSVC_LINKER) return []
  const vswhere = join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer', 'vswhere.exe')
  const query = { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
  try {
    if (existsSync(vswhere) && execFileSync(vswhere, ['-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath'], query).trim()) return []
    const gnu = 'stable-x86_64-pc-windows-gnu'
    if (execFileSync('rustup', ['toolchain', 'list'], query).split(/\r?\n/).some(line => line.startsWith(gnu))) return [`+${gnu}`]
  } catch { /* Standalone Cargo installations need no rustup override. */ }
  return []
}

function cargo(args, capture = false) {
  const env = { ...process.env, CARGO_TARGET_DIR: join(root, 'target') }
  for (const key of Object.keys(env)) if (key.toUpperCase().startsWith('CUBERIZE_')) delete env[key]
  return execFileSync('cargo', [...toolchain(), ...args, '--locked'], {
    cwd: root, encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    env,
  })
}

async function packageEngine(serverDirectory) {
  const notices = join(serverDirectory, 'notices', 'rust')
  await mkdir(notices, { recursive: true })
  await cp(binary, join(serverDirectory, 'runtime', 'cuberize-engine.exe'))
  const metadata = JSON.parse(cargo(['metadata', '--offline', '--format-version', '1'], true))
  const inventory = []
  for (const pkg of metadata.packages.filter(pkg => pkg.source)) {
    const source = dirname(pkg.manifest_path)
    const licenses = (await readdir(source)).filter(file => /^(license|copying|notice)([-.]|$)/i.test(file))
    if (!licenses.length) throw new Error(`Missing license files for ${pkg.name}`)
    const dest = join(notices, `${pkg.name}-${pkg.version}`)
    await mkdir(dest, { recursive: true })
    for (const file of licenses) await cp(join(source, file), join(dest, file), { recursive: true })
    inventory.push({ name: pkg.name, version: pkg.version, license: pkg.license, licenses })
  }
  await writeFile(join(notices, 'inventory.json'), JSON.stringify(inventory, null, 2))
  const sysroot = execFileSync('rustc', [...toolchain(), '--print', 'sysroot'], { encoding: 'utf8' }).trim()
  for (const file of ['licenses', 'COPYRIGHT-library.html', 'LICENSE-APACHE', 'LICENSE-MIT', 'COPYRIGHT']) {
    const source = join(sysroot, 'share', 'doc', 'rust', file)
    if (existsSync(source)) await cp(source, join(notices, file), { recursive: true })
  }
}

if (require.main === module) {
  if (process.argv[2] === 'test') cargo(['test'])
  else cargo(['build', '--release'])
}

module.exports = { packageEngine }
