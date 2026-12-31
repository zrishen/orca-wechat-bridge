// "Show WeChat Bridge", the worker command behind clicking the WeChat status bar item.
//
// Orca's public host API has no call that opens a plugin panel: `statusBarItems[].command` runs a
// contributed command in this worker, and the documented public CLI `orca plugin open` shows the
// panel in Orca's right sidebar (and switches to it). Plugin panels live in Orca's right sidebar;
// there is no public API for a left-sidebar plugin panel. No Orca internals are imported or read.
import { fileURLToPath } from 'node:url'
import {
  OrcaRuntime,
  choosePluginKey,
  pluginKeyFromWorkerPath,
  type PluginListEntry
} from './bridge/orca-runtime'

export const SHOW_PANEL_COMMAND_ID = 'wechat.show'
export const PLUGIN_ID = 'wechat-panel'
export const PANEL_ID = 'wechat-panel'

export interface PanelCli {
  listPlugins(): Promise<PluginListEntry[]>
  openPluginPanel(pluginKey: string, panelId: string): Promise<void>
}

/** This module's file path; an installed copy's plugin key can be read from it. */
export function workerModuleFile(): string | null {
  try {
    return fileURLToPath(import.meta.url)
  } catch {
    return null
  }
}

/**
 * Opens (or switches to) this plugin's sidebar panel through the public CLI. When `orca plugin
 * list` cannot be read, a plugin key derived from the worker path is still tried.
 */
export async function openWeChatPanel(cli: PanelCli, workerFile: string | null): Promise<void> {
  const pathKey = workerFile ? pluginKeyFromWorkerPath(workerFile, PLUGIN_ID) : null
  let entries: PluginListEntry[] = []
  let listError: unknown
  try {
    entries = await cli.listPlugins()
  } catch (error) {
    listError = error
  }
  const key = choosePluginKey(entries, { pluginId: PLUGIN_ID, panelId: PANEL_ID, pathKey })
  if (!key) {
    const reason =
      listError instanceof Error
        ? listError.message
        : listError
          ? String(listError)
          : 'no matching plugin in orca plugin list'
    throw new Error(`WeChat Bridge could not find its plugin key: ${reason}`)
  }
  await cli.openPluginPanel(key, PANEL_ID)
}

/** Default opener used by the worker: the public Orca CLI and this module's path. */
export function defaultOpenPanel(): Promise<void> {
  return openWeChatPanel(new OrcaRuntime(), workerModuleFile())
}
