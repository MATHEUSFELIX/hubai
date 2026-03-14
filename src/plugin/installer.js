import { existsSync, mkdirSync, copyFileSync, readdirSync, statSync } from 'fs';
import { join, basename } from 'path';
import { homedir } from 'os';
import { findPlugin } from './registry.js';
import { installedPlugins } from '../config/index.js';

const PLUGINS_INSTALL_DIR = join(homedir(), '.hubai', 'plugins');

function copyDirRecursive(src, dest) {
  if (!existsSync(dest)) mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src)) {
    const srcPath = join(src, entry);
    const destPath = join(dest, entry);
    if (statSync(srcPath).isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Parse plugin specifier like "hf-cli@huggingface/skills"
 * Returns { name, source }
 */
export function parsePluginSpecifier(specifier) {
  const atIndex = specifier.indexOf('@');
  if (atIndex === -1) {
    throw new Error(
      `Invalid plugin specifier "${specifier}". Expected format: <plugin-name>@<source>`
    );
  }
  const name = specifier.slice(0, atIndex);
  const source = specifier.slice(atIndex + 1);
  return { name, source };
}

/**
 * Install a plugin from a source into the user's plugin directory.
 * @param {string} pluginName   e.g. "hf-cli"
 * @param {string} source       e.g. "huggingface/skills"
 */
export async function installPlugin(pluginName, source) {
  const plugin = findPlugin(pluginName, source);

  const installDir = join(PLUGINS_INSTALL_DIR, pluginName);

  if (existsSync(installDir)) {
    throw new Error(
      `Plugin "${pluginName}" is already installed. Use "plugin update ${pluginName}" to upgrade.`
    );
  }

  // Copy plugin files to install directory
  copyDirRecursive(plugin._dir, installDir);

  // Record installation
  const record = {
    name: pluginName,
    version: plugin.version,
    source,
    description: plugin.description,
    installedAt: new Date().toISOString(),
    installDir,
    commands: plugin.commands || [],
  };
  installedPlugins.add(record);

  return record;
}

/**
 * Uninstall a plugin.
 */
export function uninstallPlugin(pluginName) {
  const record = installedPlugins.find(pluginName);
  if (!record) {
    throw new Error(`Plugin "${pluginName}" is not installed.`);
  }
  installedPlugins.remove(pluginName);
  return record;
}

/**
 * List all installed plugins.
 */
export function listInstalledPlugins() {
  return installedPlugins.getAll().plugins;
}
