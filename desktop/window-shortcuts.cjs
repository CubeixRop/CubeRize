// Handle window accelerators without installing a native menu bar. Scope them
// to this window so other applications and unfocused CubeRize windows are untouched.
function handleWindowKey(window, event, input, platform = process.platform) {
  if (input.type !== 'keyDown' || input.alt) return
  const contents = window.webContents
  const key = input.key.toLowerCase()
  const primary = platform === 'darwin' ? input.meta && !input.control : input.control && !input.meta
  if (primary) {
    const editing = { a: 'selectAll', c: 'copy', x: 'cut', v: 'paste',
      z: input.shift ? 'redo' : 'undo', ...(platform === 'win32' ? { y: 'redo' } : {}) }
    const action = editing[key]
    if (action && (!input.shift || key === 'z')) {
      event.preventDefault()
      contents[action]()
      return
    }
    if (['+', '=', '-', '0'].includes(key)) {
      event.preventDefault()
      const current = contents.getZoomLevel()
      contents.setZoomLevel(key === '0' ? 0 : Math.max(-3, Math.min(5, current + (key === '-' ? -.5 : .5))))
      return
    }
  }
  if (key === 'f11' && !input.control && !input.meta && !input.shift) {
    event.preventDefault()
    window.setFullScreen(!window.isFullScreen())
  }
}

module.exports = { handleWindowKey }
