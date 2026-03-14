import { marketplaceSources } from '../config/index.js';
import { loadSourceIndex } from './registry.js';

/**
 * Add a plugin source to the marketplace.
 * @param {string} source  e.g. "huggingface/skills"
 */
export function addMarketplaceSource(source) {
  // Validate source is accessible
  try {
    const index = loadSourceIndex(source);
    marketplaceSources.add(source);
    return {
      source,
      pluginCount: index.plugins.length,
      plugins: index.plugins.map((p) => p.name),
    };
  } catch (err) {
    throw new Error(`Cannot add source "${source}": ${err.message}`);
  }
}

/**
 * Remove a source from the marketplace.
 */
export function removeMarketplaceSource(source) {
  marketplaceSources.remove(source);
}

/**
 * Get all registered marketplace sources.
 */
export function getMarketplaceSources() {
  return marketplaceSources.getAll().sources;
}
