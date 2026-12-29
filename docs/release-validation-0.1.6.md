# CubeRize 0.1.6 validation

Checked the Windows x64 release build on 2026-12-29. The executable product and file versions, app ASAR, package and lockfile, Rust crate and lockfile, FastAPI OpenAPI version and live MCP server report `0.1.6`.

| Check | Observed result |
| --- | --- |
| Build | Lint, locked native release build, TypeScript, Vite and Windows packaging passed. |
| Automated tests | 4 Rust, 78 Python and 19 desktop/MCP tests passed (101 total). Includes real media and cancellation tests, model fixtures, rebuild and concurrent packaged MCP sessions. |
| Desktop | The packaged `--smoke-test` passed with a fresh profile, including the Home textarea, Make control and draggable window region. The packaged editor bundle contains the new render details. |
| Frozen service | With only Windows system tools on PATH, the UI loaded and the local timezone, offline render, stream verification, captions, audio and per-shot exports passed using the bundled service and media tools. |
| MCP acceptance | The packaged executable connected over stdio to an isolated local service. Three scripted assistant handoffs and next-stage guidance completed all six stages in each format, with no provider URL. Both exports included SRT captions and both scenes in each run used Windows narration. |
| Media | FFprobe reported 720 x 1280 and 1280 x 720 H.264 video, AAC audio and 192 frames over 8 seconds each. |
| Archive | All 903 files in the portable ZIP matched the packaged folder byte-for-byte. The desktop and assistant entry points in the ASAR and all 27 packaged service app files matched source/build output. The bundle includes the Rust engine, service, FFmpeg and FFprobe, licenses and runtime notices. |
| Corresponding source | The hash-verified v0.1.5 FFmpeg and FFprobe binaries were reused unchanged. Their hashes match provenance. All three source archives (FFmpeg, x264, zlib), the build script and versioned source manifest were verified against the package. |

## SHA-256

```
00a6970bd0ba46da8a14cfe31128a6bf7fd789a50aa9edd65668cf7ce67e26a5  CubeRize-Windows-x64.zip
14c593d4ba4288e09fe0b1b23e36489e610c59e3b25273a52981fa18a33e5ec4  CubeRize.exe
2c9100fad734f2ba6f43b1f92a1f0247b408bc494eec8b50221d45aba48d933e  CubeRize-media-sources-v0.1.6.tar.gz
```

Extract **CubeRize-Windows-x64.zip** in full. `CubeRize.exe` depends on adjacent files. For media tool sources and build instructions, see `CubeRize-media-sources-v0.1.6.tar.gz` on the [release](https://github.com/CubeixRop/CubeRize/releases/tag/v0.1.6).

These checks used temporary data and scripted assistant inputs. They do not measure performance or cover live hosted models, all UI interactions or other platforms. The dependency versions discussed in [v0.1.5 validation](release-validation-0.1.5.md#dependency-advisory-assessment) were not upgraded. The packaged native smoke printed Electron notices about unsupported inherited Node options and exited successfully.
