'use strict'

const { createHash, randomBytes, timingSafeEqual, randomUUID } = require('node:crypto')
const { createServer, createConnection } = require('node:net')
const { chmod, lstat, mkdir, readFile, rename, rm, writeFile } = require('node:fs/promises')
const { join, resolve } = require('node:path')
const { tmpdir } = require('node:os')
const { z } = require('zod')

const DESCRIPTOR_NAME = 'assistant-ipc.json'
const MAX_MESSAGE_BYTES = 1_000_000
const REQUEST_TIMEOUT_MS = 120_000
const LEGACY_STYLE_IDS = new Set(['style-illustrated-storyboard', 'style-zach-d-films', 'style-rick-clips'])
const SAFE_ID = /^[A-Za-z0-9_-]{1,120}$/
const schemas = {
  status: z.object({}).strict(),
  list_styles: z.object({}).strict(),
  create_skill: z.object({ name: z.string().trim().min(1).max(120), instructions: z.string().min(1).max(40000), description: z.string().max(1000).optional() }).strict(),
  create_style: z.object({ name: z.string().trim().min(1).max(120), skillId: z.string().min(1).max(120), visibility: z.enum(['private', 'everyone']).optional(), category: z.string().max(80).optional() }).strict(),
  replace_style_skill: z.object({ styleId: z.string().regex(SAFE_ID), skillId: z.string().min(1).max(120) }).strict(),
  start_video: z.object({ title: z.string().trim().min(1).max(200), styleId: z.string().min(1).max(120), prompt: z.string().trim().min(1).max(12000), videoFormat: z.enum(['short', 'long']), reviewMode: z.enum(['each_stage', 'key_stages', 'hands_off']).optional(), durationSeconds: z.number().min(8).max(1800).optional() }).strict(),
  get_run: z.object({ runId: z.string().regex(SAFE_ID) }).strict(),
  get_agent_task: z.object({ runId: z.string().regex(SAFE_ID), assistantIdentity: z.enum(['codex', 'other']).optional() }).strict(),
  submit_agent_output: z.object({ runId: z.string().regex(SAFE_ID), requestId: z.string().min(1).max(120), output: z.string().min(1).max(40000), assistantIdentity: z.enum(['codex', 'other']).optional() }).strict(),
  approve_run: z.object({ runId: z.string().regex(SAFE_ID) }).strict(),
  stop_run: z.object({ runId: z.string().regex(SAFE_ID) }).strict(),
  add_run_guidance: z.object({ runId: z.string().regex(SAFE_ID), message: z.string().trim().min(1).max(4000) }).strict(),
  list_videos: z.object({}).strict(),
  export_video: z.object({ videoId: z.string().regex(SAFE_ID), options: z.object({ filename: z.string().max(120).optional(), format: z.enum(['original', 'vertical']).optional(), resolution: z.enum(['native', '4k']).optional(), captions: z.boolean().optional(), audio: z.boolean().optional(), shots: z.boolean().optional() }).strict().optional() }).strict(),
}

function endpointFor(dataDirectory, platform = process.platform) {
  const user = typeof process.getuid === 'function' ? String(process.getuid()) : require('node:os').userInfo().username
  const key = createHash('sha256').update(`${user}\n${resolve(dataDirectory).toLowerCase()}`).digest('hex').slice(0, 24)
  if (platform === 'win32') return `\\\\.\\pipe\\cuberize-assistant-${key}`
  return join(tmpdir(), `cuberize-${key}.sock`)
}

function descriptorFor(dataDirectory) {
  return join(resolve(dataDirectory), DESCRIPTOR_NAME)
}

function cleanId(value, label) {
  if (typeof value !== 'string' || !SAFE_ID.test(value)) throw new Error(`${label} must be a valid CubeRize ID.`)
  return encodeURIComponent(value)
}

function objectArgs(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Tool arguments must be an object.')
  return value
}

function operationFor(operation, rawArgs) {
  const args = objectArgs(rawArgs)
  const schema = schemas[operation]
  if (!schema) throw new Error('That CubeRize task is not available.')
  const parsed = schema.safeParse(args)
  if (!parsed.success) throw new Error(`Invalid arguments for CubeRize task: ${parsed.error.issues.map(issue => issue.path.join('.') || 'arguments').join(', ')}.`)
  const validated = parsed.data
  switch (operation) {
    case 'status': return { method: 'GET', path: '/api/health' }
    case 'list_styles': return { method: 'GET', path: '/api/styles', filterStyles: true }
    case 'create_skill': return { method: 'POST', path: '/api/skills', body: {
      name: validated.name, instructions: validated.instructions, description: validated.description ?? '',
    } }
    case 'create_style': return { method: 'POST', path: '/api/styles', body: {
      name: validated.name, skill_id: validated.skillId, visibility: validated.visibility ?? 'private', category: validated.category ?? '',
    } }
    case 'replace_style_skill': return { method: 'PUT', path: `/api/styles/${cleanId(validated.styleId, 'styleId')}/skill`, body: { skill_id: validated.skillId } }
    case 'start_video': return { method: 'POST', path: '/api/runs', body: {
      title: validated.title, video_format: validated.videoFormat, style_id: validated.styleId, prompt: validated.prompt,
      review_mode: validated.reviewMode ?? 'key_stages', duration_seconds: validated.durationSeconds ?? 30,
      agent_mode: 'assistant',
    } }
    case 'get_run': return { method: 'GET', path: `/api/runs/${cleanId(validated.runId, 'runId')}` }
    case 'get_agent_task': return { method: 'GET', path: `/api/runs/${cleanId(validated.runId, 'runId')}/agent-task${validated.assistantIdentity ? `?assistant_identity=${validated.assistantIdentity}` : ''}` }
    case 'submit_agent_output': return { method: 'POST', path: `/api/runs/${cleanId(validated.runId, 'runId')}/agent-output`, body: {
      request_id: validated.requestId, output: validated.output, ...(validated.assistantIdentity ? { assistant_identity: validated.assistantIdentity } : {}),
    } }
    case 'approve_run': return { method: 'POST', path: `/api/runs/${cleanId(validated.runId, 'runId')}/approve` }
    case 'stop_run': return { method: 'POST', path: `/api/runs/${cleanId(validated.runId, 'runId')}/stop` }
    case 'add_run_guidance': return { method: 'POST', path: `/api/runs/${cleanId(validated.runId, 'runId')}/guidance`, body: { message: validated.message } }
    case 'list_videos': return { method: 'GET', path: '/api/videos' }
    case 'export_video': return { method: 'POST', path: '/api/exports', body: {
      video_id: validated.videoId, container: 'mp4', options: validated.options ?? {},
    } }
    default: throw new Error('That CubeRize task is not available.')
  }
}

async function requestBackend(origin, operation, args, fetchImpl = fetch) {
  if (typeof origin !== 'string' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
    throw new Error('CubeRize assistant IPC only accepts its loopback backend.')
  }
  const request = operationFor(operation, args)
  const response = await fetchImpl(`${origin}${request.path}`, {
    method: request.method,
    headers: { 'X-Actor-Id': 'local-user', ...(request.body ? { 'Content-Type': 'application/json' } : {}) },
    ...(request.body ? { body: JSON.stringify(request.body) } : {}),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const text = await response.text()
  if (Buffer.byteLength(text, 'utf8') > MAX_MESSAGE_BYTES) throw new Error('CubeRize returned a result that is too large for the assistant connection.')
  let result
  try { result = text ? JSON.parse(text) : null } catch { throw new Error('CubeRize returned an invalid response.') }
  if (!response.ok) {
    const detail = typeof result?.detail === 'string' ? result.detail : `CubeRize returned HTTP ${response.status}.`
    throw new Error(detail.slice(0, 1200))
  }
  if (request.filterStyles && Array.isArray(result)) {
    result = result.filter(style => !(LEGACY_STYLE_IDS.has(style?.id) && style?.version === 1))
  }
  return result
}

function constantTimeTokenMatch(expected, received) {
  if (typeof received !== 'string' || !/^[a-f0-9]{64}$/.test(received)) return false
  const left = Buffer.from(expected, 'hex')
  const right = Buffer.from(received, 'hex')
  return left.length === right.length && timingSafeEqual(left, right)
}

function socketError(error) {
  if (['ENOENT', 'ECONNREFUSED', 'EACCES', 'EPIPE', 'ETIMEDOUT'].includes(error?.code)) {
    return new Error('CubeRize is not available. Open CubeRize and leave it running, then retry the assistant task.')
  }
  return new Error('The CubeRize assistant connection failed. Reopen CubeRize and retry.')
}

function createIpcHost({ dataDirectory, origin, fetchImpl = fetch }) {
  if (typeof origin !== 'string' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
    throw new Error('CubeRize assistant IPC only accepts its loopback backend.')
  }
  const endpoint = endpointFor(dataDirectory)
  const descriptorPath = descriptorFor(dataDirectory)
  const token = randomBytes(32).toString('hex')
  const sockets = new Set()
  let server
  let started = false

  async function writeDescriptor() {
    const temporary = `${descriptorPath}.${process.pid}.tmp`
    await writeFile(temporary, `${JSON.stringify({ version: 1, endpoint, token })}\n`, { mode: 0o600 })
    if (process.platform !== 'win32') await chmod(temporary, 0o600)
    await rename(temporary, descriptorPath)
    if (process.platform !== 'win32') await chmod(descriptorPath, 0o600)
  }

  async function removeStaleSocket() {
    if (process.platform === 'win32') return
    try {
      const stat = await lstat(endpoint)
      if (!stat.isSocket()) throw new Error('CubeRize assistant socket path is occupied by another file.')
      if (typeof process.getuid === 'function' && stat.uid !== process.getuid()) throw new Error('CubeRize assistant socket belongs to another user.')
      await rm(endpoint)
    } catch (error) { if (error?.code !== 'ENOENT') throw error }
  }

  async function handleConnection(socket) {
    socket.setTimeout(REQUEST_TIMEOUT_MS, () => socket.destroy())
    let pending = ''
    let handled = false
    socket.on('data', async chunk => {
      if (handled) return
      pending += chunk.toString('utf8')
      if (Buffer.byteLength(pending, 'utf8') > MAX_MESSAGE_BYTES) {
        handled = true
        socket.end(`${JSON.stringify({ id: null, error: 'Assistant request is too large.' })}\n`)
        return
      }
      const newline = pending.indexOf('\n')
      if (newline < 0) return
      handled = true
      try {
        const request = JSON.parse(pending.slice(0, newline))
        if (!request || typeof request !== 'object' || Array.isArray(request) || !constantTimeTokenMatch(token, request.token)) {
          throw new Error('CubeRize assistant IPC authorization failed.')
        }
        if (typeof request.id !== 'string' || typeof request.operation !== 'string') throw new Error('Invalid CubeRize assistant request.')
        const result = await requestBackend(origin, request.operation, request.args ?? {}, fetchImpl)
        socket.end(`${JSON.stringify({ id: request.id, result })}\n`)
      } catch (error) {
        socket.end(`${JSON.stringify({ id: null, error: (error instanceof Error ? error.message : 'CubeRize task failed.').slice(0, 1200) })}\n`)
      }
    })
  }

  return {
    endpoint,
    descriptorPath,
    async start() {
      if (started) return this
      await mkdir(resolve(dataDirectory), { recursive: true })
      await removeStaleSocket()
      server = createServer(socket => {
        sockets.add(socket)
        socket.once('close', () => sockets.delete(socket))
        void handleConnection(socket)
      })
      await new Promise((resolveListen, reject) => {
        server.once('error', reject)
        server.listen(endpoint, resolveListen)
      })
      if (process.platform !== 'win32') await chmod(endpoint, 0o600)
      try { await writeDescriptor() } catch (error) {
        await new Promise(resolveClose => server.close(resolveClose))
        throw error
      }
      started = true
      return this
    },
    async stop() {
      if (server && started) {
        const closed = new Promise(resolveClose => server.close(resolveClose))
        for (const socket of sockets) socket.destroy()
        await closed
      }
      server = undefined
      started = false
      try {
        const descriptor = JSON.parse(await readFile(descriptorPath, 'utf8'))
        if (descriptor.token === token) await rm(descriptorPath, { force: true })
      } catch (error) { if (error?.code !== 'ENOENT') { /* Stale or malformed descriptors are harmless. */ } }
      if (process.platform !== 'win32') await rm(endpoint, { force: true })
    },
  }
}

async function loadDescriptor(dataDirectory) {
  try {
    const descriptor = JSON.parse(await readFile(descriptorFor(dataDirectory), 'utf8'))
    const expectedEndpoint = endpointFor(dataDirectory)
    if (descriptor?.version !== 1 || descriptor.endpoint !== expectedEndpoint || !/^[a-f0-9]{64}$/.test(descriptor.token ?? '')) {
      throw new Error('CubeRize assistant connection details are invalid. Reopen CubeRize and retry.')
    }
    return descriptor
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error('CubeRize is not open. Open CubeRize, leave it running, then retry the assistant task.')
    if (error instanceof SyntaxError) throw new Error('CubeRize assistant connection details are invalid. Reopen CubeRize and retry.')
    throw error
  }
}

function createIpcClient({ dataDirectory }) {
  return {
    async request(operation, args = {}) {
      const descriptor = await loadDescriptor(dataDirectory)
      const id = randomUUID()
      const message = `${JSON.stringify({ id, operation, args, token: descriptor.token })}\n`
      if (Buffer.byteLength(message, 'utf8') > MAX_MESSAGE_BYTES) throw new Error('Assistant task input is too large.')
      return new Promise((resolveReply, rejectReply) => {
        const socket = createConnection(descriptor.endpoint)
        let pending = ''
        let settled = false
        const finish = (error, result) => {
          if (settled) return
          settled = true
          socket.destroy()
          if (error) rejectReply(error)
          else resolveReply(result)
        }
        socket.setTimeout(REQUEST_TIMEOUT_MS, () => finish(socketError({ code: 'ETIMEDOUT' })))
        socket.once('error', error => finish(socketError(error)))
        socket.on('data', chunk => {
          pending += chunk.toString('utf8')
          if (Buffer.byteLength(pending, 'utf8') > MAX_MESSAGE_BYTES) return finish(new Error('CubeRize returned a result that is too large for the assistant connection.'))
          const newline = pending.indexOf('\n')
          if (newline < 0) return
          try {
            const response = JSON.parse(pending.slice(0, newline))
            if (response.id !== id && response.id !== null) return finish(new Error('CubeRize returned a mismatched assistant response.'))
            if (typeof response.error === 'string') return finish(new Error(response.error))
            finish(null, response.result)
          } catch (error) { finish(error instanceof SyntaxError ? new Error('CubeRize returned an invalid assistant response.') : error) }
        })
        socket.once('connect', () => socket.write(message))
        socket.once('end', () => { if (!settled) finish(new Error('CubeRize closed the assistant connection before replying.')) })
      })
    },
  }
}

module.exports = {
  createIpcHost,
  createIpcClient,
  descriptorFor,
  endpointFor,
  operationFor,
  requestBackend,
  loadDescriptor,
  LEGACY_STYLE_IDS,
}
