// Clipboard access is restricted to disposable GitHub-hosted Windows runners.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const net = require('node:net')
const { spawn, spawnSync } = require('node:child_process')
const asar = require('@electron/asar')
const { backendEnvironment } = require('./backend.cjs')
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

async function check(folder, output) {
  const source = asar.extractFile(path.join(folder, 'resources/app.asar'), 'main.cjs').toString()
  const lines = source.split('\n')
  const isolationLine = lines.findIndex(line => line.includes('const ownsInstance ='))
  const readyLine = lines.findIndex(line => line.includes("process.stdout.write('CubeRize desktop smoke test passed."))
  assert.ok(isolationLine >= 0 && readyLine >= 0, 'Supported native smoke entry required')
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'cuberize-ci-editing-'))
  const listener = net.createServer()
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve))
  const port = listener.address().port
  await new Promise(resolve => listener.close(resolve))
  const environment = backendEnvironment(process.env, profile)
  for (const key of Object.keys(environment)) if (key.startsWith('CUBERIZE_')) delete environment[key]
  const child = spawn(path.join(folder, 'CubeRize.exe'), ['--inspect-brk=127.0.0.1:'+port, '--smoke-test'], {
    env: environment, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  })
  let stdout = '', stderr = '', socket, send
  child.stdout.on('data', data => { stdout += data })
  child.stderr.on('data', data => { stderr += data })
  const exited = new Promise(resolve => child.once('exit', code => resolve(code)))
  try {
    let targets
    for (let attempt=0; attempt<300; attempt++) {
      if (child.exitCode !== null) throw Error('Native process exited before inspector')
      try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.length) break } catch {}
      await pause(100)
    }
    assert.ok(targets?.length, 'Native inspector unavailable')
    socket = new WebSocket(targets[0].webSocketDebuggerUrl)
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once:true }); socket.addEventListener('error', reject, { once:true }) })
    let sequence=0
    const requests=new Map(), breakpoints=new Map()
    send = (method, params={}) => new Promise((resolve,reject) => {
      const id=++sequence
      const timer=setTimeout(()=>{requests.delete(id);reject(Error('Inspector timeout: '+method))},60000)
      requests.set(id,{resolve,reject,timer})
      socket.send(JSON.stringify({id,method,params}))
    })
    socket.addEventListener('message', event => {
      const message=JSON.parse(event.data)
      if (message.id) {
        const request=requests.get(message.id)
        if (!request) return
        requests.delete(message.id); clearTimeout(request.timer)
        if (message.error) request.reject(Error(message.error.message)); else request.resolve(message.result)
      } else if (message.method==='Debugger.paused') {
        const frame=message.params.callFrames[0]
        const resolve=breakpoints.get(frame.location.lineNumber)
        if (resolve) {breakpoints.delete(frame.location.lineNumber);resolve(frame)}
        else void send('Debugger.resume').catch(()=>{})
      }
    })
    const pausedAt = line => new Promise((resolve,reject) => {
      const timer=setTimeout(()=>reject(Error('Native breakpoint timeout')),60000)
      breakpoints.set(line, frame=>{clearTimeout(timer);resolve(frame)})
    })
    await send('Runtime.enable'); await send('Debugger.enable')
    for (const line of [isolationLine,readyLine]) await send('Debugger.setBreakpointByUrl',{urlRegex:'main[.]cjs$',lineNumber:line})
    const isolated=pausedAt(isolationLine)
    void send('Runtime.runIfWaitingForDebugger').catch(()=>{})
    let frame=await isolated
    await send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression:`app.setPath("userData",${JSON.stringify(profile)})`})
    const ready=pausedAt(readyLine)
    await send('Debugger.resume'); frame=await ready
    const captured=await send('Debugger.evaluateOnCallFrame',{callFrameId:frame.callFrameId,expression:'globalThis.__editing={window:mainWindow,clipboard:process.mainModule.require("electron").clipboard,quit:app.quit.bind(app)};app.quit=()=>{};({version:app.getVersion(),electron:process.versions.electron,menuAbsent:Menu.getApplicationMenu()===null})',returnByValue:true})
    assert.ok(!captured.exceptionDetails, JSON.stringify(captured.exceptionDetails))
    await send('Debugger.resume')
    async function evaluate(expression) {
      const response=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
      if (response.exceptionDetails) throw Error(JSON.stringify(response.exceptionDetails))
      return response.result.value
    }
    const snapshots=await evaluate(String.raw`(async()=>{
      const {window,clipboard}=globalThis.__editing, contents=window.webContents
      const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
      const key=async(keyCode,modifiers=["control"])=>{contents.sendInputEvent({type:"keyDown",keyCode,modifiers});contents.sendInputEvent({type:"keyUp",keyCode,modifiers});await delay(200)}
      const result=[]
      const snapshot=async(label)=>{const state=await contents.executeJavaScript('(()=>{const e=document.querySelector("textarea");return {value:e.value,start:e.selectionStart,end:e.selectionEnd,active:document.activeElement===e,focused:document.hasFocus()}})()');result.push({label,...state,clipboard:await clipboard.readText(),visible:window.isVisible()})}
      await clipboard.writeText("CUBERIZE_CI_CLIPBOARD")
      await contents.executeJavaScript('document.querySelector("textarea").focus()');contents.focus()
      await contents.insertText("CubeRize editing");await delay(200);await snapshot("typed")
      await key("A");await snapshot("select-all")
      await key("Z");await snapshot("undo")
      await key("Y");await snapshot("redo")
      await key("Z");await key("Z",["control","shift"]);await snapshot("shift-redo")
      await key("A");await key("C");await snapshot("copy")
      await key("Right");await key("V");await snapshot("paste-copy")
      await key("A");await key("X");await snapshot("cut")
      await key("V");await snapshot("paste-cut")
      await clipboard.clear()
      return result
    })()`)
    const result={folder,profile,meta:captured.result.value,snapshots}
    await fs.writeFile(output,JSON.stringify(result,null,2))
    for (const snapshot of snapshots) assert.ok(snapshot.active && snapshot.focused && !snapshot.visible, 'Input focus/hidden window invariant: '+snapshot.label)
    const byLabel=Object.fromEntries(snapshots.map(snapshot=>[snapshot.label,snapshot]))
    assert.equal(byLabel.typed.value,'CubeRize editing')
    assert.equal(byLabel['select-all'].start,0); assert.equal(byLabel['select-all'].end,16)
    assert.equal(byLabel.undo.value,'')
    for (const label of ['redo','shift-redo','copy']) assert.equal(byLabel[label].value,'CubeRize editing')
    assert.equal(byLabel.copy.clipboard,'CubeRize editing')
    assert.equal(byLabel['paste-copy'].value,'CubeRize editingCubeRize editing')
    assert.equal(byLabel.cut.value,''); assert.equal(byLabel.cut.clipboard,byLabel['paste-copy'].value)
    assert.equal(byLabel['paste-cut'].value,byLabel['paste-copy'].value)
    await evaluate('setTimeout(()=>globalThis.__editing.quit(),100);true')
    socket.close()
    assert.equal(await Promise.race([exited,pause(30000).then(()=>'timeout')]),0)
    console.log('PASS native editing/clipboard '+result.meta.version)
  } finally {
    if (socket?.readyState===1) {
      try {await send('Runtime.evaluate',{expression:'if(globalThis.__editing)setTimeout(()=>__editing.quit(),100)'})} catch {}
      socket.close()
    }
    for (let attempt=0;attempt<50 && child.exitCode===null;attempt++) await pause(100)
    if (child.exitCode===null) spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'})
    await fs.writeFile(output+'.log',stdout+stderr)
  }
}

if (process.platform!=='win32' || process.env.GITHUB_ACTIONS!=='true' || process.env.RUNNER_ENVIRONMENT!=='github-hosted') {
  console.error('This clipboard smoke requires a disposable GitHub-hosted Windows runner.')
  process.exitCode=1
} else {
  const [folder,output]=process.argv.slice(2)
  if (!folder || !output) throw Error('Usage: node desktop/native-editing-smoke.cjs <package-folder> <results.json>')
  void check(path.resolve(folder),path.resolve(output)).catch(error=>{console.error(error);process.exitCode=1})
}
