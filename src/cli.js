import { program } from 'commander';
import { config } from './config/index.js';
import {
  addMarketplaceSource,
  removeMarketplaceSource,
  getMarketplaceSources,
  installPlugin,
  uninstallPlugin,
  listInstalledPlugins,
  parsePluginSpecifier,
  listAllPlugins,
} from './plugin/index.js';

program
  .name('hubai')
  .description('Hub AI — AI-powered CLI with plugin marketplace')
  .version('1.0.0');

// ---------------------------------------------------------------------------
// plugin marketplace
// ---------------------------------------------------------------------------
const marketplace = program.command('plugin').description('Manage plugins');

const mkt = marketplace.command('marketplace').description('Manage plugin marketplace sources');

mkt
  .command('add <source>')
  .description('Add a plugin source to the marketplace (e.g. huggingface/skills)')
  .action((source) => {
    try {
      const result = addMarketplaceSource(source);
      console.log(`Source "${source}" added to marketplace.`);
      console.log(`Available plugins (${result.pluginCount}): ${result.plugins.join(', ')}`);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

mkt
  .command('remove <source>')
  .description('Remove a plugin source from the marketplace')
  .action((source) => {
    try {
      removeMarketplaceSource(source);
      console.log(`Source "${source}" removed.`);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

mkt
  .command('list')
  .description('List all registered marketplace sources')
  .action(() => {
    const sources = getMarketplaceSources();
    if (!sources.length) {
      console.log('No marketplace sources registered.');
      return;
    }
    console.log('Registered marketplace sources:');
    for (const s of sources) console.log(`  - ${s}`);
  });

mkt
  .command('browse')
  .description('Browse all plugins from registered sources')
  .action(() => {
    const sources = getMarketplaceSources();
    if (!sources.length) {
      console.log('No marketplace sources registered. Use "plugin marketplace add <source>" first.');
      return;
    }
    const all = listAllPlugins(sources);
    for (const { source, plugins, error } of all) {
      if (error) {
        console.error(`  [${source}] Error: ${error}`);
        continue;
      }
      console.log(`\nSource: ${source}`);
      for (const p of plugins) {
        console.log(`  ${p.name} — ${p.description}`);
      }
    }
  });

// ---------------------------------------------------------------------------
// plugin install / uninstall / list
// ---------------------------------------------------------------------------
marketplace
  .command('install <specifier>')
  .description('Install a plugin (e.g. hf-cli@huggingface/skills)')
  .action(async (specifier) => {
    try {
      const { name, source } = parsePluginSpecifier(specifier);
      console.log(`Installing plugin "${name}" from "${source}"...`);
      const record = await installPlugin(name, source);
      console.log(`Plugin "${record.name}" v${record.version} installed successfully.`);
      if (record.commands.length) {
        console.log('Available commands:');
        for (const cmd of record.commands) {
          console.log(`  hubai ${cmd.name}  — ${cmd.description}`);
        }
      }
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

marketplace
  .command('uninstall <name>')
  .description('Uninstall a plugin by name')
  .action((name) => {
    try {
      uninstallPlugin(name);
      console.log(`Plugin "${name}" uninstalled.`);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

marketplace
  .command('list-installed')
  .description('List all installed plugins')
  .action(() => {
    const plugins = listInstalledPlugins();
    if (!plugins.length) {
      console.log('No plugins installed.');
      return;
    }
    console.log('Installed plugins:');
    for (const p of plugins) {
      console.log(`  ${p.name}@${p.version} (from ${p.source}) — ${p.description}`);
    }
  });

// ---------------------------------------------------------------------------
// Load installed plugins dynamically
// ---------------------------------------------------------------------------
async function loadInstalledPlugins() {
  const plugins = listInstalledPlugins();
  for (const pluginRecord of plugins) {
    try {
      const { pathToFileURL } = await import('url');
      const { join } = await import('path');
      const entrypoint = join(pluginRecord.installDir, 'index.js');
      const mod = await import(pathToFileURL(entrypoint).href);
      if (typeof mod.register === 'function') {
        mod.register(program, { config });
      }
    } catch (err) {
      console.warn(`Warning: Failed to load plugin "${pluginRecord.name}": ${err.message}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Parse and run
// ---------------------------------------------------------------------------
await loadInstalledPlugins();
program.parse(process.argv);
