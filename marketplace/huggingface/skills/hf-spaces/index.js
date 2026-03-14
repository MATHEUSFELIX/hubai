/**
 * hf-spaces — HuggingFace Spaces management plugin for hubai
 */
import { Command } from 'commander';

const HF_API_BASE = 'https://huggingface.co/api';

function getToken(config) {
  return config?.get?.()?.hf_token ?? process.env.HF_TOKEN ?? null;
}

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

export function register(program, { config }) {
  const space = new Command('space').description('HuggingFace Spaces management');

  space
    .command('list')
    .description('List your HuggingFace Spaces')
    .action(async () => {
      try {
        const token = getToken(config);
        if (!token) throw new Error('Not authenticated. Run "hubai hf login" or set HF_TOKEN.');
        const user = await hfFetch('/whoami', token);
        const spaces = await hfFetch(`/spaces?author=${user.name}`, token);
        if (!spaces.length) { console.log('No spaces found.'); return; }
        console.log(`\nYour Spaces (${spaces.length}):\n`);
        for (const s of spaces) {
          console.log(`  ${s.id}  [${s.cardData?.sdk ?? 'unknown'}]`);
          console.log(`    https://huggingface.co/spaces/${s.id}\n`);
        }
      } catch (err) {
        console.error(`Error: ${err.message}`);
        process.exit(1);
      }
    });

  space
    .command('info <spaceId>')
    .description('Show info about a specific Space')
    .action(async (spaceId) => {
      try {
        const token = getToken(config);
        const info = await hfFetch(`/spaces/${spaceId}`, token);
        console.log(`Space: ${info.id}`);
        console.log(`SDK: ${info.cardData?.sdk ?? 'unknown'}`);
        console.log(`Author: ${info.author ?? 'unknown'}`);
        console.log(`Likes: ${info.likes ?? 0}`);
        console.log(`URL: https://huggingface.co/spaces/${info.id}`);
      } catch (err) {
        console.error(`Error: ${err.message}`);
        process.exit(1);
      }
    });

  program.addCommand(space);
}
