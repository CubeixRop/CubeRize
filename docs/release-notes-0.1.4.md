# CubeRize v0.1.4

This release capitalizes the CubeRize wordmark in the desktop interface and aligns the page title, package, and API version metadata at 0.1.4.

Windows downloads include a complete portable ZIP, the direct executable, a matching media-source archive, and SHA-256 checksums. The direct `CubeRize.exe` requires its adjacent support files from the ZIP; it is not a self-contained installer.

Validation passed for lint, the production UI build, 74 backend tests, 15 desktop/MCP tests, and the packaged UI/runtime checks documented in `release-validation-0.1.4.md`.

The regression hunt reviewed all 33 changed paths from v0.1.2 to v0.1.3. No regression was confirmed; one Windows text-editing-shortcut candidate remains unresolved because the paired native input experiment could not run. Coverage is incomplete; this release does not claim to be regression-free or to fix that candidate. See `regression-review-0.1.4.md`.
