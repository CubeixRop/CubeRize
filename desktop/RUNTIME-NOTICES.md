# CubeRize packaged runtime

CubeRize's own application code is MIT licensed. The separately distributed
runtime components retain their upstream licenses.

- Electron includes Chromium and Node.js. Its `LICENSE` and `LICENSES.chromium.html`
  accompany the desktop executable.
- The native `server/runtime/cuberize-engine.exe` is built from the MIT-licensed
  `engine/` crate. `rust/inventory.json` lists pinned dependencies, versions and
  accompanying license texts. Keep the complete `rust/` notices directory.
- The Python service is frozen with PyInstaller. `python/PYTHON-LICENSE.txt` is
  Python's license, and `python/inventory.json` records the isolated build's
  dependency versions, project links, and collected license paths. It also lists
  build tools, which need not all be imported into the frozen executable.
  PyInstaller's GPL license includes an exception permitting distribution of
  generated applications under their own terms. The collected PyInstaller
  license text contains the controlling exception.
- Pillow wheels include bundled image-library license notices under its license
  directory; retain those notices with the package.
- `server/tools/ffmpeg.exe` and `ffprobe.exe` are separate media-tool processes,
  not application-owned code. The selected build uses libx264 and is GPL
  licensed. `ffmpeg/LICENSE`, the dependency license texts, `ffmpeg/provenance.json`,
  and `ffmpeg/build-configuration.txt` preserve the license terms, exact source
  commits, external-library identities, and configuration. The official Windows
  release uses FFmpeg, x264, and zlib built from the supplied source archive; it does
  not redistribute the development machine's full third-party codec build.
  `ffmpeg/provenance.json` records the binary SHA-256 values and source URL.
  Release builds also include `ffmpeg/SOURCE-MANIFEST.json`, identifying the
  matching corresponding-source release archive, and the source build script.
  `ffmpeg/packaged-binary-hashes.json` records the copied tools' exact hashes.

Official upstream references:

- https://www.python.org/doc/essays/blurb/
- https://pyinstaller.org/en/stable/license.html
- https://pyinstaller.org/en/stable/operating-mode.html
- https://ffmpeg.org/legal.html
- https://www.gyan.dev/ffmpeg/builds/

The FFmpeg GPL source-distribution requirements apply to public redistribution.
Distribute the matching corresponding source and build materials with the binary
release, or provide equivalent access alongside the release. Upstream source
links and this notice alone do not establish that those requirements have been
satisfied. The packager preserves provenance; it does not grant a new license or
claim automated legal clearance.
