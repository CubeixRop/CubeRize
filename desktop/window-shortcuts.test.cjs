const test = require('node:test')
const assert = require('node:assert/strict')
const { handleWindowKey } = require('./window-shortcuts.cjs')

function probe(input, platform = 'win32', zoom = 0, fullscreen = false) {
  const calls = []
  const contents = Object.fromEntries(['selectAll', 'copy', 'cut', 'paste', 'undo', 'redo'].map(action => [action, () => calls.push(action)]))
  contents.getZoomLevel = () => zoom
  contents.setZoomLevel = value => calls.push(['zoom', value])
  const window = { webContents: contents, isFullScreen: () => fullscreen, setFullScreen: value => calls.push(['fullscreen', value]) }
  handleWindowKey(window, { preventDefault: () => calls.push('preventDefault') }, { type: 'keyDown', ...input }, platform)
  return calls
}

test('menu-free Windows text editing dispatches each native action once', () => {
  for (const [key, action] of Object.entries({ a: 'selectAll', c: 'copy', x: 'cut', v: 'paste', z: 'undo', y: 'redo' })) {
    assert.deepEqual(probe({ key, control: true }), ['preventDefault', action])
    assert.deepEqual(probe({ key: key.toUpperCase(), control: true }), ['preventDefault', action])
  }
  assert.deepEqual(probe({ key: 'Z', control: true, shift: true }), ['preventDefault', 'redo'])
})

test('typing, key-up, AltGr, unrelated modifiers and shifted clipboard keys pass through', () => {
  for (const input of [{ key: 'a' }, { key: 'a', control: true, type: 'keyUp' },
    { key: 'a', control: true, alt: true }, { key: '+', control: true, alt: true },
    { key: 'v', control: true, shift: true }, { key: 'z', control: true, meta: true },
    { key: 'z', meta: true }, { key: 'F11', shift: true }]) assert.deepEqual(probe(input), [])
})

test('macOS uses Command editing and Shift+Command+Z redo', () => {
  assert.deepEqual(probe({ key: 'z', meta: true }, 'darwin'), ['preventDefault', 'undo'])
  assert.deepEqual(probe({ key: 'z', meta: true, shift: true }, 'darwin'), ['preventDefault', 'redo'])
  assert.deepEqual(probe({ key: 'z', control: true }, 'darwin'), [])
})

test('fullscreen and bounded zoom remain available without a menu', () => {
  assert.deepEqual(probe({ key: 'F11' }), ['preventDefault', ['fullscreen', true]])
  assert.deepEqual(probe({ key: 'F11' }, 'win32', 0, true), ['preventDefault', ['fullscreen', false]])
  for (const [key, zoom, expected] of [['+', 0, .5], ['=', 5, 5], ['-', -3, -3], ['0', 4, 0]]) {
    assert.deepEqual(probe({ key, control: true }, 'win32', zoom), ['preventDefault', ['zoom', expected]])
  }
})
