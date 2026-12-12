'use strict'

const { homedir } = require('node:os')
const { join } = require('node:path')
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js')
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js')
const { z } = require('zod')
const { createIpcClient } = require('./ipc.cjs')

function dataDirectory() {
  if (process.env.CUBERIZE_DATA_DIRECTORY) return process.env.CUBERIZE_DATA_DIRECTORY
  if (process.platform === 'win32') return join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'CubeRize')
  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Application Support', 'CubeRize')
  return join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'CubeRize')
}

function result(value) {
  const text = JSON.stringify(value ?? null)
  const structuredContent = Array.isArray(value) ? { items: value } : value ?? {}
  return { content: [{ type: 'text', text }], structuredContent }
}

function failure(error) {
  return { content: [{ type: 'text', text: error instanceof Error ? error.message : 'CubeRize assistant task failed.' }], isError: true }
}

function tool(server, client, name, description, inputSchema, operation, transform = value => value) {
  server.registerTool(name, { title: name.replaceAll('_', ' '), description, inputSchema }, async args => {
    // MCP clientInfo is display provenance, never an authorization decision.
    // Only a canonical identity is forwarded; arbitrary client strings are not stored.
    const identity = /^(?:openai[-_ ])?codex(?:[-_ ]|$)/i.test(server.server.getClientVersion()?.name || '') ? 'codex' : 'other'
    const request = ['get_agent_task', 'submit_agent_output'].includes(operation) ? { ...args, assistantIdentity: identity } : args
    try { return result(transform(await client.request(operation, request))) } catch (error) { return failure(error) }
  })
}

function createServer({ dataDirectory: directory = dataDirectory() } = {}) {
  const server = new McpServer({ name: 'cuberize-assistant', version: require('../package.json').version }, { maxToolInputElements: 20_000 })
  const client = createIpcClient({ dataDirectory: directory })
  tool(server, client, 'status', 'Check whether the CubeRize local service is available and report its capabilities.', {}, 'status')
  tool(server, client, 'list_styles', 'List saved CubeRize styles. Legacy name-only presets are omitted.', {}, 'list_styles')
  tool(server, client, 'create_skill', 'Save a reusable CubeRize skill from explicit instructions.', {
    name: z.string().min(1).max(120), instructions: z.string().min(1).max(40000), description: z.string().max(1000).optional(),
  }, 'create_skill')
  tool(server, client, 'create_style', 'Save a CubeRize style that points at an existing skill.', {
    name: z.string().min(1).max(120), skillId: z.string().min(1).max(120), visibility: z.enum(['private', 'everyone']).optional(), category: z.string().max(80).optional(),
  }, 'create_style')
  tool(server, client, 'replace_style_skill', 'Replace the skill attached to a style for future runs.', {
    styleId: z.string().min(1).max(120), skillId: z.string().min(1).max(120),
  }, 'replace_style_skill')
  tool(server, client, 'start_video', 'Start an assistant-authored CubeRize run. Poll get_run and get_agent_task, author the requested stage output, and submit it.', {
    title: z.string().min(1).max(200), styleId: z.string().min(1).max(120), prompt: z.string().min(1).max(12000),
    videoFormat: z.enum(['short', 'long']), reviewMode: z.enum(['each_stage', 'key_stages', 'hands_off']).optional(), durationSeconds: z.number().min(8).max(1800).optional(),
  }, 'start_video')
  tool(server, client, 'get_run', 'Read the current state of a CubeRize production run.', { runId: z.string().min(1).max(120) }, 'get_run')
  tool(server, client, 'get_agent_task', 'Get the next assistant-authored stage request, including its system and user brief.', { runId: z.string().min(1).max(120) }, 'get_agent_task')
  tool(server, client, 'submit_agent_output', 'Submit the assistant-authored output for the current requested stage. Script output is narration; storyboard and visuals output are JSON as specified by the task.', {
    runId: z.string().min(1).max(120), requestId: z.string().min(1).max(120), output: z.string().min(1).max(40000),
  }, 'submit_agent_output')
  tool(server, client, 'approve_run', 'Approve a run paused at a review checkpoint.', { runId: z.string().min(1).max(120) }, 'approve_run')
  tool(server, client, 'stop_run', 'Stop a queued or active CubeRize run.', { runId: z.string().min(1).max(120) }, 'stop_run')
  tool(server, client, 'add_run_guidance', 'Add direction for the next eligible model-authored stage of a run.', { runId: z.string().min(1).max(120), message: z.string().min(1).max(4000) }, 'add_run_guidance')
  tool(server, client, 'list_videos', 'List locally stored CubeRize video records.', {}, 'list_videos')
  tool(server, client, 'export_video', 'Export a ready CubeRize video using explicit export options.', {
    videoId: z.string().min(1).max(120), options: z.object({
      filename: z.string().max(120).optional(), format: z.enum(['original', 'vertical']).optional(), resolution: z.enum(['native', '4k']).optional(), captions: z.boolean().optional(), audio: z.boolean().optional(), shots: z.boolean().optional(),
    }).strict().optional(),
  }, 'export_video')
  return server
}

async function main(options = {}) {
  const server = createServer(options)
  const transport = new StdioServerTransport()
  await server.connect(transport)
  return server
}

if (require.main === module) {
  void main().catch(error => {
    process.stderr.write(`${error instanceof Error ? error.message : 'CubeRize assistant server failed.'}\n`)
    process.exitCode = 1
  })
}

module.exports = { createServer, dataDirectory, main }
