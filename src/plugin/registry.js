import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MARKETPLACE_DIR = join(__dirname, '../../marketplace');

/**
 * Resolve a source path like "huggingface/skills" to a local marketplace directory.
 * In production, this could also resolve remote URLs from a central registry.
 */
function resolveSourcePath(source) {
  const parts = source.split('/');
  return join(MARKETPLACE_DIR, ...parts);
}

/**
 * Load the index of plugins available from a source.
 */
export function loadSourceIndex(source) {
  const sourcePath = resolveSourcePath(source);
  const indexFile = join(sourcePath, 'index.json');

  if (!existsSync(indexFile)) {
    throw new Error(`Source "${source}" not found or missing index.json at ${indexFile}`);
  }

  try {
    return JSON.parse(readFileSync(indexFile, 'utf-8'));
  } catch (err) {
    throw new Error(`Failed to parse index for source "${source}": ${err.message}`);
  }
}

/**
 * Find a specific plugin definition within a source.
 * @param {string} pluginName  e.g. "hf-cli"
 * @param {string} source      e.g. "huggingface/skills"
 */
export function findPlugin(pluginName, source) {
  const index = loadSourceIndex(source);
  const plugin = index.plugins.find((p) => p.name === pluginName);
  if (!plugin) {
    throw new Error(`Plugin "${pluginName}" not found in source "${source}"`);
  }

  const sourcePath = resolveSourcePath(source);
  const pluginDir = join(sourcePath, plugin.dir || pluginName);
  const pluginManifestFile = join(pluginDir, 'plugin.json');

  if (!existsSync(pluginManifestFile)) {
    throw new Error(`Plugin manifest not found at ${pluginManifestFile}`);
  }

  const manifest = JSON.parse(readFileSync(pluginManifestFile, 'utf-8'));
  return { ...manifest, _dir: pluginDir, _source: source };
}

/**
 * List all plugins from all registered sources.
 */
export function listAllPlugins(sources) {
  const results = [];
  for (const source of sources) {
    try {
      const index = loadSourceIndex(source);
      results.push({ source, plugins: index.plugins });
    } catch (err) {
      results.push({ source, error: err.message, plugins: [] });
    }
  }
  return results;
}
