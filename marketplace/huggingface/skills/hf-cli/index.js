/**
 * hf-cli — HuggingFace Hub CLI plugin for hubai
 *
 * Provides commands to interact with HuggingFace Hub:
 *   login, whoami, search, model info/download,
 *   dataset info/download, space list, cache management.
 */

import { Command } from 'commander';

const HF_API_BASE = 'https://huggingface.co/api';

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

function getToken(config) {
  return config?.get?.()?.hf_token ?? process.env.HF_TOKEN ?? null;
}

function requireToken(config) {
  const token = getToken(config);
  if (!token) {
    throw new Error(
      'Not authenticated. Run "hubai hf login" or set the HF_TOKEN environment variable.'
    );
  }
  return token;
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

async function hfFetch(path, token = null, opts = {}) {
  const { default: fetch } = await import('node-fetch');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${HF_API_BASE}${path}`, { ...opts, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HuggingFace API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// Command implementations
// ---------------------------------------------------------------------------

async function cmdLogin(config) {
  const readline = await import('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const token = await new Promise((resolve) => {
    rl.question('Enter your HuggingFace API token (https://huggingface.co/settings/tokens): ', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

  if (!token) throw new Error('No token provided.');

  // Validate the token
  const user = await hfFetch('/whoami', token);

  const cfg = config.get();
  cfg.hf_token = token;
  config.set(cfg);

  console.log(`Logged in as: ${user.name}`);
}

async function cmdWhoami(config) {
  const token = requireToken(config);
  const user = await hfFetch('/whoami', token);
  console.log(`Name:  ${user.name}`);
  console.log(`Email: ${user.email ?? '(not set)'}`);
  console.log(`URL:   https://huggingface.co/${user.name}`);
}

async function cmdSearch(query, options) {
  const type = options.type || 'model';
  const limit = parseInt(options.limit, 10) || 10;
  const validTypes = ['model', 'dataset', 'space'];
  if (!validTypes.includes(type)) {
    throw new Error(`--type must be one of: ${validTypes.join(', ')}`);
  }

  const params = new URLSearchParams({ search: query, limit: String(limit) });
  const results = await hfFetch(`/${type}s?${params}`);

  if (!results.length) {
    console.log(`No ${type}s found for "${query}".`);
    return;
  }

  console.log(`\nTop ${results.length} ${type}s matching "${query}":\n`);
  for (const item of results) {
    const id = item.modelId ?? item.id;
    const likes = item.likes ?? 0;
    const downloads = item.downloads ?? 0;
    console.log(`  ${id}`);
    console.log(`    Likes: ${likes}  Downloads: ${downloads}`);
    console.log(`    URL: https://huggingface.co/${id}\n`);
  }
}

async function cmdModelInfo(modelId) {
  const info = await hfFetch(`/models/${modelId}`);
  console.log(`Model: ${info.modelId}`);
  console.log(`Author: ${info.author ?? 'unknown'}`);
  console.log(`Downloads: ${info.downloads ?? 0}`);
  console.log(`Likes: ${info.likes ?? 0}`);
  console.log(`Pipeline: ${info.pipeline_tag ?? 'n/a'}`);
  console.log(`License: ${info.cardData?.license ?? 'n/a'}`);
  console.log(`URL: https://huggingface.co/${info.modelId}`);
  if (info.tags?.length) console.log(`Tags: ${info.tags.join(', ')}`);
}

async function cmdModelDownload(modelId, options) {
  const { execSync } = await import('child_process');
  const dest = options.dest ?? `./${modelId.replace('/', '_')}`;
  console.log(`Downloading model "${modelId}" to "${dest}"...`);
  console.log('(Requires git-lfs and huggingface-cli or git clone)');
  const url = `https://huggingface.co/${modelId}`;
  execSync(`git clone ${url} "${dest}"`, { stdio: 'inherit' });
  console.log(`Done. Model saved to "${dest}".`);
}

async function cmdDatasetInfo(datasetId) {
  const info = await hfFetch(`/datasets/${datasetId}`);
  console.log(`Dataset: ${info.id}`);
  console.log(`Author: ${info.author ?? 'unknown'}`);
  console.log(`Downloads: ${info.downloads ?? 0}`);
  console.log(`Likes: ${info.likes ?? 0}`);
  console.log(`License: ${info.cardData?.license ?? 'n/a'}`);
  console.log(`URL: https://huggingface.co/datasets/${info.id}`);
  if (info.tags?.length) console.log(`Tags: ${info.tags.join(', ')}`);
}

async function cmdDatasetDownload(datasetId, options) {
  const { execSync } = await import('child_process');
  const dest = options.dest ?? `./${datasetId.replace('/', '_')}`;
  console.log(`Downloading dataset "${datasetId}" to "${dest}"...`);
  const url = `https://huggingface.co/datasets/${datasetId}`;
  execSync(`git clone ${url} "${dest}"`, { stdio: 'inherit' });
  console.log(`Done. Dataset saved to "${dest}".`);
}

async function cmdSpaceList(config) {
  const token = requireToken(config);
  const user = await hfFetch('/whoami', token);
  const spaces = await hfFetch(`/spaces?author=${user.name}`, token);
  if (!spaces.length) {
    console.log('No spaces found.');
    return;
  }
  console.log(`\nYour Spaces (${spaces.length}):\n`);
  for (const s of spaces) {
    console.log(`  ${s.id}`);
    console.log(`    SDK: ${s.cardData?.sdk ?? 'unknown'}`);
    console.log(`    URL: https://huggingface.co/spaces/${s.id}\n`);
  }
}

async function cmdCache() {
  const { homedir } = await import('os');
  const { existsSync, readdirSync, statSync } = await import('fs');
  const { join } = await import('path');

  const cacheDir = join(homedir(), '.cache', 'huggingface', 'hub');
  if (!existsSync(cacheDir)) {
    console.log('Cache directory does not exist:', cacheDir);
    return;
  }

  let totalSize = 0;
  const entries = [];

  function walk(dir) {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) {
        walk(full);
      } else {
        totalSize += stat.size;
      }
    }
  }

  for (const entry of readdirSync(cacheDir)) {
    const full = join(cacheDir, entry);
    if (statSync(full).isDirectory()) {
      entries.push(entry);
      walk(full);
    }
  }

  console.log(`Cache directory: ${cacheDir}`);
  console.log(`Cached repos: ${entries.length}`);
  console.log(`Total size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
}

// ---------------------------------------------------------------------------
// Plugin registration hook
// ---------------------------------------------------------------------------

/**
 * Called by hubai when the plugin is loaded.
 * @param {import('commander').Command} program  Root hubai commander instance
 * @param {{ config: object }} context           hubai plugin context
 */
export function register(program, { config }) {
  const hf = new Command('hf').description('HuggingFace Hub CLI');

  hf.command('login')
    .description('Authenticate with HuggingFace Hub')
    .action(() => cmdLogin(config).catch(fatal));

  hf.command('whoami')
    .description('Show currently authenticated user')
    .action(() => cmdWhoami(config).catch(fatal));

  hf.command('search <query>')
    .description('Search for models, datasets, or spaces')
    .option('-t, --type <type>', 'Type to search: model|dataset|space', 'model')
    .option('-l, --limit <n>', 'Max results to return', '10')
    .action((query, opts) => cmdSearch(query, opts).catch(fatal));

  // model sub-group
  const model = new Command('model').description('Model commands');
  model.command('info <modelId>').description('Show model info').action((id) => cmdModelInfo(id).catch(fatal));
  model.command('download <modelId>')
    .description('Download a model')
    .option('-d, --dest <path>', 'Destination directory')
    .action((id, opts) => cmdModelDownload(id, opts).catch(fatal));
  hf.addCommand(model);

  // dataset sub-group
  const dataset = new Command('dataset').description('Dataset commands');
  dataset.command('info <datasetId>').description('Show dataset info').action((id) => cmdDatasetInfo(id).catch(fatal));
  dataset.command('download <datasetId>')
    .description('Download a dataset')
    .option('-d, --dest <path>', 'Destination directory')
    .action((id, opts) => cmdDatasetDownload(id, opts).catch(fatal));
  hf.addCommand(dataset);

  // space sub-group
  const space = new Command('space').description('Space commands');
  space.command('list').description('List your spaces').action(() => cmdSpaceList(config).catch(fatal));
  hf.addCommand(space);

  hf.command('cache').description('Show HuggingFace cache info').action(() => cmdCache().catch(fatal));

  program.addCommand(hf);
}

function fatal(err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
