import { assert, test } from 'orca/testing'
import { readFileSync } from 'node:fs'
import {
  OrcaRuntime,
  choosePluginKey,
  normalizePluginList,
  pluginKeyFromWorkerPath,
  type CliExecOptions,
  type CliExecResult,
  type CliRunner,
  type PluginListEntry
} from './bridge/orca-runtime'
import {
  PANEL_ID,
  PLUGIN_ID,
  SHOW_PANEL_COMMAND_ID,
  openWeChatPanel,
  workerModuleFile,
  type PanelCli
} from './open-panel'

interface RecordedCli {
  command: string
  args: readonly string[]
  options: CliExecOptions
}

function okEnvelope(result: unknown): CliExecResult {
  return { stdout: JSON.stringify({ ok: true, result }), stderr: '', exitCode: 0 }
}

function fakeCli(handler: (call: RecordedCli) => CliExecResult, calls: RecordedCli[] = []): CliRunner {
  return async (command, args, options) => {
    const call = { command, args, options }
    calls.push(call)
    return handler(call)
  }
}

const installedEntry: PluginListEntry = {
  pluginKey: 'zrishen.wechat-panel',
  status: 'running',
  isDev: false,
  panelIds: [PANEL_ID]
}
const devEntry: PluginListEntry = {
  pluginKey: 'local.wechat-panel',
  status: 'running',
  isDev: true,
  panelIds: [PANEL_ID]
}

test('manifest wires the WeChat status bar item to the Show WeChat Bridge command', () => {
  const manifest = JSON.parse(readFileSync(new URL('../orca-plugin.json', import.meta.url), 'utf8')) as {
    id: string
    contributes: {
      commands: Array<{ id: string; title: string }>
      statusBarItems: Array<{ id: string; command?: string }>
    }
  }
  assert.equal(manifest.id, PLUGIN_ID)
  const item = manifest.contributes.statusBarItems.find((entry) => entry.id === 'wechat-status')
  const command = manifest.contributes.commands.find((entry) => entry.id === SHOW_PANEL_COMMAND_ID)
  assert.ok(item)
  assert.equal(item.command, SHOW_PANEL_COMMAND_ID)
  assert.ok(command)
  assert.equal(command.title, 'Show WeChat Bridge')
})

test('normalizePluginList keeps plugin keys, status, dev flag and panel ids', () => {
  const entries = normalizePluginList({
    plugins: [
      {
        pluginKey: 'zrishen.wechat-panel',
        status: 'running',
        isDev: false,
        panels: [{ id: 'wechat-panel' }]
      },
      {
        pluginKey: 'local.wechat-panel',
        status: 'idle',
        isDev: true,
        panels: [{ id: 'wechat-panel' }]
      },
      { pluginKey: '', status: 'running' },
      { status: 'running', panels: [] },
      { pluginKey: 'other.plugin', status: 'running', panels: [{ id: 3 }, { id: 'x' }] }
    ]
  })
  assert.deepEqual(entries, [
    {
      pluginKey: 'zrishen.wechat-panel',
      status: 'running',
      isDev: false,
      panelIds: ['wechat-panel']
    },
    {
      pluginKey: 'local.wechat-panel',
      status: 'idle',
      isDev: true,
      panelIds: ['wechat-panel']
    },
    { pluginKey: 'other.plugin', status: 'running', isDev: false, panelIds: ['x'] }
  ])
  assert.deepEqual(normalizePluginList(null), [])
  assert.deepEqual(normalizePluginList({ plugins: 'nope' }), [])
})

test('pluginKeyFromWorkerPath reads installed and current plugin folders only', () => {
  const installed =
    'C:\\Users\\demo\\AppData\\Roaming\\orca\\plugins\\zrishen.wechat-panel\\e607fd640fe4951f4ce3055bb2309fa512819f34a974131e50aac018b71ad192\\src\\worker.ts'
  assert.equal(pluginKeyFromWorkerPath(installed, PLUGIN_ID), 'zrishen.wechat-panel')
  assert.equal(
    pluginKeyFromWorkerPath(
      '/home/me/.config/orca/plugins/local.wechat-panel/current/src/open-panel.ts',
      PLUGIN_ID
    ),
    'local.wechat-panel'
  )
  assert.equal(pluginKeyFromWorkerPath('D:\\code\\orca-weixin-panel\\src\\worker.ts', PLUGIN_ID), null)
  assert.equal(
    pluginKeyFromWorkerPath('C:\\plugins\\acme.other\\0123456789abcdef0123\\src\\worker.ts', PLUGIN_ID),
    null
  )
  assert.equal(pluginKeyFromWorkerPath(null, PLUGIN_ID), null)
})

test('choosePluginKey prefers this copy, then the only usable, dev, running or path fallback', () => {
  const options = { pluginId: PLUGIN_ID, panelId: PANEL_ID }
  const idleEntry: PluginListEntry = {
    pluginKey: 'acme.wechat-panel',
    status: 'idle',
    isDev: false,
    panelIds: [PANEL_ID]
  }
  const disabledEntry: PluginListEntry = {
    pluginKey: 'other.wechat-panel',
    status: 'disabled',
    isDev: false,
    panelIds: [PANEL_ID]
  }
  const wrongPanelEntry: PluginListEntry = {
    pluginKey: 'other.wechat-panel',
    status: 'running',
    isDev: false,
    panelIds: ['other-panel']
  }
  const otherPluginEntry: PluginListEntry = {
    pluginKey: 'zrishen.other',
    status: 'running',
    isDev: false,
    panelIds: [PANEL_ID]
  }

  assert.equal(
    choosePluginKey([devEntry, installedEntry], { ...options, pathKey: 'zrishen.wechat-panel' }),
    'zrishen.wechat-panel'
  )
  assert.equal(choosePluginKey([installedEntry], { ...options, pathKey: null }), 'zrishen.wechat-panel')
  assert.equal(
    choosePluginKey([installedEntry, devEntry], { ...options, pathKey: null }),
    'local.wechat-panel'
  )
  assert.equal(
    choosePluginKey([idleEntry, installedEntry], { ...options, pathKey: 'missing.wechat-panel' }),
    'zrishen.wechat-panel'
  )
  assert.equal(
    choosePluginKey([disabledEntry, wrongPanelEntry, otherPluginEntry], {
      ...options,
      pathKey: 'local.wechat-panel'
    }),
    'local.wechat-panel'
  )
  assert.equal(choosePluginKey([], { ...options, pathKey: null }), null)
})

test('OrcaRuntime opens a plugin panel through the public CLI and parses the plugin list', async () => {
  const calls: RecordedCli[] = []
  const runner = fakeCli((call) => {
    if (call.args[0] === 'plugin' && call.args[1] === 'list') {
      return okEnvelope({
        plugins: [
          {
            pluginKey: 'zrishen.wechat-panel',
            status: 'running',
            isDev: false,
            panels: [{ id: PANEL_ID, title: 'WeChat Bridge' }]
          }
        ]
      })
    }
    if (call.args[0] === 'plugin' && call.args[1] === 'open') {
      return okEnvelope({ kind: 'panel', pluginKey: call.args[2], panelId: PANEL_ID })
    }
    return okEnvelope({})
  }, calls)
  const runtime = new OrcaRuntime({ runner, cliCommand: 'orca', env: {} })
  assert.deepEqual(await runtime.listPlugins(), [installedEntry])
  await runtime.openPluginPanel('zrishen.wechat-panel', PANEL_ID)
  assert.deepEqual(calls[0].args, ['plugin', 'list', '--json'])
  assert.deepEqual(calls[1].args, [
    'plugin',
    'open',
    'zrishen.wechat-panel',
    '--panel',
    'wechat-panel',
    '--json'
  ])
})

function panelCli(options: {
  entries?: PluginListEntry[]
  listError?: Error
  openError?: Error
}): { cli: PanelCli; opened: Array<[string, string]> } {
  const opened: Array<[string, string]> = []
  return {
    opened,
    cli: {
      async listPlugins() {
        if (options.listError) throw options.listError
        return options.entries ?? []
      },
      async openPluginPanel(pluginKey, panelId) {
        opened.push([pluginKey, panelId])
        if (options.openError) throw options.openError
      }
    }
  }
}

const INSTALLED_WORKER =
  'C:\\Users\\demo\\AppData\\Roaming\\orca\\plugins\\zrishen.wechat-panel\\e607fd640fe4951f4ce3055bb2309fa512819f34a974131e50aac018b71ad192\\src\\worker.ts'

test('openWeChatPanel opens this copy of the panel and falls back to the worker path key', async () => {
  const installed = panelCli({ entries: [devEntry, installedEntry] })
  await openWeChatPanel(installed.cli, INSTALLED_WORKER)
  assert.deepEqual(installed.opened, [[installedEntry.pluginKey, PANEL_ID]])

  const dev = panelCli({ entries: [installedEntry, devEntry] })
  await openWeChatPanel(dev.cli, 'D:\\code\\orca-weixin-panel\\src\\open-panel.ts')
  assert.deepEqual(dev.opened, [[devEntry.pluginKey, PANEL_ID]])

  const fallback = panelCli({ listError: new Error('orca plugin list failed') })
  await openWeChatPanel(fallback.cli, INSTALLED_WORKER)
  assert.deepEqual(fallback.opened, [[installedEntry.pluginKey, PANEL_ID]])
})

test('openWeChatPanel reports missing plugin keys and propagates open failures', async () => {
  const unknown = panelCli({ listError: new Error('orca plugin list failed') })
  await assert.rejects(
    () => openWeChatPanel(unknown.cli, null),
    (error: unknown) =>
      error instanceof Error &&
      /could not find its plugin key/.test(error.message) &&
      /orca plugin list failed/.test(error.message)
  )
  assert.deepEqual(unknown.opened, [])

  const noMatch = panelCli({ entries: [] })
  await assert.rejects(
    () => openWeChatPanel(noMatch.cli, 'D:\\code\\orca-weixin-panel\\src\\open-panel.ts'),
    /no matching plugin in orca plugin list/
  )

  const failing = panelCli({ entries: [installedEntry], openError: new Error('no_workspace') })
  await assert.rejects(
    () => openWeChatPanel(failing.cli, INSTALLED_WORKER),
    (error: unknown) => error instanceof Error && /no_workspace/.test(error.message)
  )
  assert.deepEqual(failing.opened, [[installedEntry.pluginKey, PANEL_ID]])
})

test('workerModuleFile resolves this module path', () => {
  const file = workerModuleFile()
  assert.ok(file && file.endsWith('open-panel.ts'))
})
