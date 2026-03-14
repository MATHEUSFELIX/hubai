/**
 * hf-inference — HuggingFace Inference API plugin for hubai
 */
import { Command } from 'commander';

const HF_INFERENCE_API = 'https://api-inference.huggingface.co/models';

function getToken(config) {
  return config?.get?.()?.hf_token ?? process.env.HF_TOKEN ?? null;
}

async function runInference(modelId, input, options, config) {
  const { default: fetch } = await import('node-fetch');
  const token = getToken(config);
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const body = { inputs: input };
  const res = await fetch(`${HF_INFERENCE_API}/${modelId}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Inference API error ${res.status}: ${text}`);
  }

  const result = await res.json();
  console.log(JSON.stringify(result, null, 2));
}

export function register(program, { config }) {
  const infer = new Command('infer').description('HuggingFace Inference API');

  infer
    .command('run <modelId> <input>')
    .description('Run inference on a HuggingFace model')
    .action((modelId, input) =>
      runInference(modelId, input, {}, config).catch((err) => {
        console.error(`Error: ${err.message}`);
        process.exit(1);
      })
    );

  infer
    .command('list-tasks')
    .description('List common supported inference tasks')
    .action(() => {
      const tasks = [
        'text-classification', 'token-classification', 'question-answering',
        'summarization', 'translation', 'text-generation', 'text2text-generation',
        'fill-mask', 'sentence-similarity', 'image-classification',
        'object-detection', 'image-segmentation', 'automatic-speech-recognition',
        'audio-classification', 'zero-shot-classification',
      ];
      console.log('Supported inference tasks:');
      for (const t of tasks) console.log(`  - ${t}`);
    });

  program.addCommand(infer);
}
