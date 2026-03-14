/**
 * Tests for the hubai plugin marketplace system
 */
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// ---------------------------------------------------------------------------
// Registry tests
// ---------------------------------------------------------------------------
describe('HuggingFace skills registry', () => {
  it('has a valid index.json', () => {
    const indexPath = join(ROOT, 'marketplace/huggingface/skills/index.json');
    expect(existsSync(indexPath)).toBe(true);
    const index = JSON.parse(readFileSync(indexPath, 'utf-8'));
    expect(index.name).toBe('huggingface/skills');
    expect(Array.isArray(index.plugins)).toBe(true);
    expect(index.plugins.length).toBeGreaterThan(0);
  });

  it('lists hf-cli in the registry', () => {
    const indexPath = join(ROOT, 'marketplace/huggingface/skills/index.json');
    const index = JSON.parse(readFileSync(indexPath, 'utf-8'));
    const hfCli = index.plugins.find((p) => p.name === 'hf-cli');
    expect(hfCli).toBeDefined();
    expect(hfCli.dir).toBe('hf-cli');
  });
});

// ---------------------------------------------------------------------------
// hf-cli plugin manifest tests
// ---------------------------------------------------------------------------
describe('hf-cli plugin manifest', () => {
  const manifestPath = join(ROOT, 'marketplace/huggingface/skills/hf-cli/plugin.json');

  it('has a valid plugin.json', () => {
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    expect(manifest.name).toBe('hf-cli');
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest.entrypoint).toBe('index.js');
  });

  it('declares expected commands', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    const commandNames = manifest.commands.map((c) => c.name);
    expect(commandNames).toContain('hf login');
    expect(commandNames).toContain('hf whoami');
    expect(commandNames).toContain('hf search');
    expect(commandNames).toContain('hf model info');
    expect(commandNames).toContain('hf model download');
    expect(commandNames).toContain('hf dataset info');
    expect(commandNames).toContain('hf dataset download');
    expect(commandNames).toContain('hf space list');
    expect(commandNames).toContain('hf cache');
  });

  it('has an entrypoint file', () => {
    const entryPath = join(ROOT, 'marketplace/huggingface/skills/hf-cli/index.js');
    expect(existsSync(entryPath)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// parsePluginSpecifier tests
// ---------------------------------------------------------------------------
describe('parsePluginSpecifier', () => {
  it('parses "hf-cli@huggingface/skills"', async () => {
    const { parsePluginSpecifier } = await import('../src/plugin/installer.js');
    const result = parsePluginSpecifier('hf-cli@huggingface/skills');
    expect(result.name).toBe('hf-cli');
    expect(result.source).toBe('huggingface/skills');
  });

  it('throws on missing @ separator', async () => {
    const { parsePluginSpecifier } = await import('../src/plugin/installer.js');
    expect(() => parsePluginSpecifier('hf-cli')).toThrow('Invalid plugin specifier');
  });

  it('parses specifiers with nested source paths', async () => {
    const { parsePluginSpecifier } = await import('../src/plugin/installer.js');
    const result = parsePluginSpecifier('my-plugin@org/category/source');
    expect(result.name).toBe('my-plugin');
    expect(result.source).toBe('org/category/source');
  });
});

// ---------------------------------------------------------------------------
// Registry loadSourceIndex tests
// ---------------------------------------------------------------------------
describe('loadSourceIndex', () => {
  it('loads the huggingface/skills index', async () => {
    const { loadSourceIndex } = await import('../src/plugin/registry.js');
    const index = loadSourceIndex('huggingface/skills');
    expect(index.name).toBe('huggingface/skills');
    expect(index.plugins).toBeInstanceOf(Array);
  });

  it('throws on unknown source', async () => {
    const { loadSourceIndex } = await import('../src/plugin/registry.js');
    expect(() => loadSourceIndex('nonexistent/source')).toThrow();
  });
});

// ---------------------------------------------------------------------------
// findPlugin tests
// ---------------------------------------------------------------------------
describe('findPlugin', () => {
  it('finds hf-cli in huggingface/skills', async () => {
    const { findPlugin } = await import('../src/plugin/registry.js');
    const plugin = findPlugin('hf-cli', 'huggingface/skills');
    expect(plugin.name).toBe('hf-cli');
    expect(plugin.version).toBeDefined();
    expect(plugin._source).toBe('huggingface/skills');
  });

  it('throws for unknown plugin', async () => {
    const { findPlugin } = await import('../src/plugin/registry.js');
    expect(() => findPlugin('nonexistent-plugin', 'huggingface/skills')).toThrow();
  });
});
