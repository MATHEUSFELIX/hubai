import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const CONFIG_DIR = join(homedir(), '.hubai');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');
const MARKETPLACE_SOURCES_FILE = join(CONFIG_DIR, 'marketplace-sources.json');
const INSTALLED_PLUGINS_FILE = join(CONFIG_DIR, 'installed-plugins.json');

function ensureConfigDir() {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function readJSON(filePath, defaultValue = {}) {
  if (!existsSync(filePath)) return defaultValue;
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8'));
  } catch {
    return defaultValue;
  }
}

function writeJSON(filePath, data) {
  ensureConfigDir();
  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export const config = {
  get: () => readJSON(CONFIG_FILE, {}),
  set: (data) => writeJSON(CONFIG_FILE, data),
};

export const marketplaceSources = {
  getAll: () => readJSON(MARKETPLACE_SOURCES_FILE, { sources: [] }),
  add: (source) => {
    const data = marketplaceSources.getAll();
    if (!data.sources.includes(source)) {
      data.sources.push(source);
      writeJSON(MARKETPLACE_SOURCES_FILE, data);
    }
    return data;
  },
  remove: (source) => {
    const data = marketplaceSources.getAll();
    data.sources = data.sources.filter((s) => s !== source);
    writeJSON(MARKETPLACE_SOURCES_FILE, data);
    return data;
  },
};

export const installedPlugins = {
  getAll: () => readJSON(INSTALLED_PLUGINS_FILE, { plugins: [] }),
  add: (plugin) => {
    const data = installedPlugins.getAll();
    const exists = data.plugins.findIndex((p) => p.name === plugin.name);
    if (exists >= 0) {
      data.plugins[exists] = plugin;
    } else {
      data.plugins.push(plugin);
    }
    writeJSON(INSTALLED_PLUGINS_FILE, data);
    return data;
  },
  remove: (name) => {
    const data = installedPlugins.getAll();
    data.plugins = data.plugins.filter((p) => p.name !== name);
    writeJSON(INSTALLED_PLUGINS_FILE, data);
    return data;
  },
  find: (name) => {
    const data = installedPlugins.getAll();
    return data.plugins.find((p) => p.name === name);
  },
};

export const CONFIG_DIR_PATH = CONFIG_DIR;
